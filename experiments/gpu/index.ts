import { RANDOM } from "@/shared/random"
import climate from "./climate.wgsl?raw"
import CpuWorker from "./cpu.worker?worker&inline"
import main from "./main.wgsl?raw"
import type { Job, Packed } from "./pack"
import stars from "./stars.wgsl?raw"
import worlds from "./worlds.wgsl?raw"

declare const __EVEN__: boolean
const STRIDE = 256
const PUNTED = 0xffffffff
const ROW_WORDS = 3
const MOST_ROWS = 64

function fnv(text: string): number {
	let hash = 2166136261
	for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
	return hash >>> 0
}
const source = (salt: number) => `${[stars, worlds, climate, main].join("\n")}\nconst SALT = ${salt};\nconst EVEN = ${__EVEN__};`.replace(/\bH\("([^"]+)"\)/g, (_, text: string) => `${fnv(text)}u`)

type Gpu = { device: GPUDevice; pipeline: GPUComputePipeline; compile: number; adapter: string }

async function gpu(): Promise<Gpu> {
	const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" })
	if (!adapter) throw new Error("no adapter")
	const { maxStorageBufferBindingSize, maxBufferSize } = adapter.limits
	const device = await adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize, maxBufferSize } })
	device.lost.then((lost) => console.error("device lost", lost.message))
	const start = performance.now()
	const module = device.createShaderModule({ code: source(Math.floor(Math.random() * 1e9)) })
	const { messages } = await module.getCompilationInfo()
	const errors = messages.filter(({ type }) => type === "error")
	if (errors.length) throw new Error(errors.map(({ lineNum, message }) => `${lineNum}: ${message} | ${source(0).split("\n")[lineNum - 1]}`).join("\n"))
	const pipeline = await device.createComputePipelineAsync({ layout: "auto", compute: { module, entryPoint: "main" } })
	return { device, pipeline, compile: performance.now() - start, adapter: `${adapter.info.vendor} ${adapter.info.architecture} ${adapter.info.device} ${adapter.info.description}` }
}

type Survey = { head: Uint32Array; rows: Uint32Array; ms: number; batches: number[] }

async function onGpu({ device, pipeline, seed, count, batch }: Gpu & { seed: string; count: number; batch: number }): Promise<Survey> {
	const { STORAGE, COPY_SRC, COPY_DST, MAP_READ, UNIFORM } = GPUBufferUsage
	const begun = performance.now()
	const make = (size: number, usage: number) => device.createBuffer({ size, usage })
	const head = make(count * 8, STORAGE | COPY_SRC)
	const rows = make(Math.min(device.limits.maxStorageBufferBindingSize, count * MOST_ROWS * ROW_WORDS * 4), STORAGE | COPY_SRC)
	const used = make(4, STORAGE | COPY_SRC)
	const scratch = make(batch * STRIDE * ROW_WORDS * 4, STORAGE)
	const galaxy = fnv(`galaxy:${RANDOM.seedToNumber(seed)}:`)
	const batches: number[] = []
	for (let first = 0; first < count; first += batch) {
		const size = Math.min(batch, count - first)
		const job = make(16, UNIFORM | COPY_DST)
		device.queue.writeBuffer(job, 0, Uint32Array.of(first, size, galaxy, STRIDE))
		const bindGroup = device.createBindGroup({
			layout: pipeline.getBindGroupLayout(0),
			entries: [job, head, rows, used, scratch].map((buffer, binding) => ({ binding, resource: { buffer } })),
		})
		const encoder = device.createCommandEncoder()
		const pass = encoder.beginComputePass()
		pass.setPipeline(pipeline)
		pass.setBindGroup(0, bindGroup)
		pass.dispatchWorkgroups(Math.ceil(size / 64))
		pass.end()
		const start = performance.now()
		device.queue.submit([encoder.finish()])
		await device.queue.onSubmittedWorkDone()
		batches.push(performance.now() - start)
	}
	const read = async (from: GPUBuffer, size: number) => {
		const to = make(size, COPY_DST | MAP_READ)
		const encoder = device.createCommandEncoder()
		encoder.copyBufferToBuffer(from, 0, to, 0, size)
		device.queue.submit([encoder.finish()])
		await to.mapAsync(GPUMapMode.READ)
		const result = new Uint32Array(to.getMappedRange().slice(0))
		to.destroy()
		return result
	}
	const total = (await read(used, 4))[0]!
	const [heads, table] = await Promise.all([read(head, count * 8), read(rows, Math.max(4, total * ROW_WORDS * 4))])
	const ms = performance.now() - begun
	for (const buffer of [head, rows, used, scratch]) buffer.destroy()
	return { head: heads, rows: table, ms, batches }
}

type Pool = { run: (jobs: Job[]) => Promise<{ parts: Packed[]; ms: number }>; stop: () => void }

function pool(size: number): Pool {
	const workers = Array.from({ length: size }, () => new CpuWorker())
	const run = (jobs: Job[]) =>
		new Promise<{ parts: Packed[]; ms: number }>((resolve, reject) => {
			const start = performance.now()
			const parts: Packed[] = []
			let next = 0
			if (jobs.length === 0) resolve({ parts, ms: 0 })
			for (const worker of workers) {
				const feed = () => next < jobs.length && worker.postMessage(jobs[next++]!)
				worker.onerror = (error) => reject(new Error(error.message))
				worker.onmessage = ({ data }: MessageEvent<Packed>) => {
					parts.push(data)
					if (parts.length === jobs.length) resolve({ parts, ms: performance.now() - start })
					else feed()
				}
				feed()
			}
		})
	return { run, stop: () => workers.forEach((worker) => worker.terminate()) }
}

const split = ({ seed, systems, homes, size }: Job & { size: number }): Job[] =>
	Array.from({ length: Math.ceil(systems.length / size) }, (_, at) => ({ seed, homes, systems: systems.slice(at * size, (at + 1) * size) }))

const FIELDS: [string, number, number, number][] = [
	["kind", 0, 0, 7], ["type", 0, 3, 31], ["size", 0, 8, 31], ["material", 0, 13, 7], ["air", 0, 16, 7], ["thickness", 0, 19, 15], ["lock", 0, 23, 7], ["life", 0, 26, 15],
	["liquid", 1, 0, 15], ["chemistry", 1, 4, 7], ["hazards", 1, 7, 255], ["ecology", 1, 15, 7], ["oddity", 1, 18, 7], ["habitability", 1, 21, 127],
]

function compare({ head, rows }: Pick<Survey, "head" | "rows">, parts: Packed[]) {
	const fields: Record<string, number> = {}
	const samples: unknown[] = []
	const stats = { systems: 0, punted: 0, sameSystems: 0, rowCountDiffers: 0, worlds: 0, sameWorlds: 0, belts: 0, sameBelts: 0, warmest: 0, gardensCpu: 0, gardensGpu: 0, gardensBoth: 0, mostRows: 0, rowsInAll: 0 }
	const a = new Float32Array(rows.buffer)
	for (const part of parts) {
		const b = new Float32Array(part.rows.buffer)
		part.systems.forEach((system, at) => {
			const start = head[system * 2]!
			const count = head[system * 2 + 1]!
			if (count === PUNTED) return stats.punted++
			stats.systems++
			const from = part.offset[at]!
			const wanted = part.offset[at + 1]! - from
			stats.mostRows = Math.max(stats.mostRows, wanted)
			stats.rowsInAll += wanted
			if (wanted !== count) {
				stats.rowCountDiffers++
				if (samples.length < 12) samples.push({ system, count, wanted })
				return
			}
			let same = true
			for (let row = 0; row < count; row++) {
				const g = (start + row) * 3
				const c = (from + row) * 3
				const equal = rows[g] === part.rows[c] && rows[g + 1] === part.rows[c + 1]
				if ((part.rows[c]! & 7) === 0) {
					stats.belts++
					if (equal) stats.sameBelts++
					else {
						same = false
						if (samples.length < 12) samples.push({ system, row, belt: [rows[g], rows[g + 1], part.rows[c], part.rows[c + 1]] })
					}
					continue
				}
				stats.worlds++
				const garden = [rows[g + 1]! >>> 21, part.rows[c + 1]! >>> 21].map((score) => (score & 127) > 8)
				stats.gardensGpu += Number(garden[0])
				stats.gardensCpu += Number(garden[1])
				stats.gardensBoth += Number(garden[0] && garden[1])
				if (equal) {
					stats.sameWorlds++
					stats.warmest = Math.max(stats.warmest, Math.abs(a[g + 2]! / b[c + 2]! - 1))
					continue
				}
				same = false
				const wrong: Record<string, [number, number]> = {}
				for (const [name, word, shift, mask] of FIELDS) {
					const mine = (rows[g + word]! >>> shift) & mask
					const theirs = (part.rows[c + word]! >>> shift) & mask
					if (mine !== theirs) {
						fields[name] = (fields[name] ?? 0) + 1
						wrong[name] = [mine, theirs]
					}
				}
				if (samples.length < 12) samples.push({ system, row, type: (part.rows[c]! >>> 3) & 31, moon: (part.rows[c]! >>> 30) & 1, wrong, kelvin: [a[g + 2], b[c + 2]] })
			}
			if (same) stats.sameSystems++
		})
	}
	return { stats, fields, samples }
}

const punted = ({ head }: Survey) => Uint32Array.from({ length: head.length / 2 }, (_, system) => system).filter((system) => head[system * 2 + 1] === PUNTED)
const all = (count: number) => Uint32Array.from({ length: count }, (_, system) => system)

export const TRIAL = { gpu, onGpu, pool, split, compare, punted, all, source }
Object.assign(globalThis, { TRIAL })
