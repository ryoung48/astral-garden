import { LAYOUT } from "@/model/system/generator/layout"
import { PROGRAM } from "@/model/system/generator/program"
import type { Asked, Batch, GenerateParams, Generator, Room, RunParams, Stage, Used } from "@/model/system/generator/types"
import { RANDOM } from "@/shared/random"

const STAGES: Stage[] = ["stars", "places", "moons", "worlds"]
const WORD = 4
const GROUP = 64
const CAPITAL_BIT = 2 ** 31
const TRIES = 32
const MOST = 8192
const ROOMIER = 1.25
const PER_SYSTEM: Room = { bodies: 12, moons: 24, belts: 4 }
const LEAST: Room = { bodies: 256, moons: 512, belts: 256 }
const BINDINGS: GPUBufferBindingType[] = ["uniform", "storage", "storage", "storage", "storage", "storage", "storage"]

async function create(device: GPUDevice): Promise<Generator> {
	const layout = device.createBindGroupLayout({
		entries: BINDINGS.map((type, binding) => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { type } })),
	})
	const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] })
	const pipelines = await Promise.all(
		STAGES.map((stage) =>
			device.createComputePipelineAsync({
				layout: pipelineLayout,
				compute: { module: device.createShaderModule({ code: PROGRAM.source(stage) }), entryPoint: PROGRAM.ENTRY[stage] },
			}),
		),
	)
	return { device, layout, pipelines: Object.fromEntries(STAGES.map((stage, at) => [stage, pipelines[at]!])) as Generator["pipelines"] }
}

function _roomFor(count: number): Room {
	const rows = (key: keyof Room) => Math.max(LEAST[key], count * PER_SYSTEM[key])
	return { bodies: rows("bodies"), moons: rows("moons"), belts: rows("belts") }
}

async function _read({ device, parts }: { device: GPUDevice; parts: [from: GPUBuffer, words: number][] }): Promise<ArrayBuffer[]> {
	const encoder = device.createCommandEncoder()
	const copies = parts.map(([from, words]) => {
		const copy = device.createBuffer({ size: Math.max(1, words) * WORD, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
		if (words > 0) encoder.copyBufferToBuffer(from, 0, copy, 0, words * WORD)
		return copy
	})
	device.queue.submit([encoder.finish()])
	await Promise.all(copies.map((copy) => copy.mapAsync(GPUMapMode.READ)))
	return copies.map((copy, at) => {
		const held = copy.getMappedRange().slice(0, parts[at]![1] * WORD)
		copy.destroy()
		return held
	})
}

async function _run({ generator, seed, asked, searching, room }: RunParams): Promise<{ used: Used; buffers: GPUBuffer[] }> {
	const { device, layout, pipelines } = generator
	const count = asked.length / 2
	const storage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
	const make = (words: number, usage: number) => device.createBuffer({ size: words * WORD, usage })
	const job = make(8, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST)
	const buffers = [
		job,
		make(asked.length, storage),
		make(count * LAYOUT.SYSTEM, storage),
		make(room.bodies * LAYOUT.BODY, storage),
		make(room.moons * LAYOUT.MOON, storage),
		make(room.belts * LAYOUT.BELT, storage),
		make(LAYOUT.COUNTERS + room.bodies, storage),
	]
	const groups = make(3, GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST)
	const counters = buffers[6]!
	device.queue.writeBuffer(job, 0, Uint32Array.of(count, RANDOM.hash(`galaxy:${RANDOM.seedToNumber(seed)}:`), room.bodies, room.moons, room.belts, Number(searching)))
	device.queue.writeBuffer(buffers[1]!, 0, asked as Uint32Array<ArrayBuffer>)
	device.queue.writeBuffer(counters, 0, Uint32Array.of(0, 0, 0, 0, 0, 1, 1, 0))
	const bindGroup = device.createBindGroup({ layout, entries: buffers.map((buffer, binding) => ({ binding, resource: { buffer } })) })
	const encoder = device.createCommandEncoder()
	const dispatch = (stage: Stage, indirect: boolean) => {
		const pass = encoder.beginComputePass()
		pass.setPipeline(pipelines[stage])
		pass.setBindGroup(0, bindGroup)
		if (indirect) pass.dispatchWorkgroupsIndirect(groups, 0)
		else pass.dispatchWorkgroups(Math.ceil(count / GROUP))
		pass.end()
	}
	dispatch("stars", false)
	dispatch("places", false)
	encoder.copyBufferToBuffer(counters, 4 * WORD, groups, 0, 3 * WORD)
	dispatch("moons", true)
	dispatch("worlds", true)
	device.queue.submit([encoder.finish()])
	const [held] = await _read({ device, parts: [[counters, 4]] })
	const [bodies, moons, belts, hosts] = new Uint32Array(held!)
	groups.destroy()
	return { used: { bodies: bodies!, moons: moons!, belts: belts!, hosts: hosts! }, buffers }
}

async function _roomy(params: Omit<RunParams, "room">): ReturnType<typeof _run> {
	let room = _roomFor(params.asked.length / 2)
	for (;;) {
		const result = await _run({ ...params, room })
		const { used } = result
		if (used.bodies <= room.bodies && used.moons <= room.moons && used.belts <= room.belts) return result
		for (const buffer of result.buffers) buffer.destroy()
		const more = (key: keyof Room) => Math.max(room[key], Math.ceil(used[key] * ROOMIER))
		room = { bodies: more("bodies"), moons: more("moons"), belts: more("belts") }
	}
}

function _pack(systems: Asked[], attempts: Uint32Array): Uint32Array {
	const asked = new Uint32Array(systems.length * 2)
	systems.forEach(({ system, capital }, at) => {
		asked[at * 2] = capital ? system + CAPITAL_BIT : system
		asked[at * 2 + 1] = attempts[at]!
	})
	return asked
}

async function _attempts({ generator, seed, systems }: GenerateParams): Promise<Uint32Array> {
	const attempts = new Uint32Array(systems.length)
	let open = systems.flatMap(({ capital }, at) => (capital ? [at] : []))
	for (let first = 0; open.length > 0; first += TRIES) {
		const tries = open.flatMap((at) => Array.from({ length: TRIES }, (_, step) => ({ at, attempt: first + step })))
		const verdicts = new Uint8Array(tries.length)
		for (let from = 0; from < tries.length; from += MOST) {
			const some = tries.slice(from, from + MOST)
			const asked = _pack(
				some.map(({ at }) => systems[at]!),
				Uint32Array.from(some, ({ attempt }) => attempt),
			)
			const { buffers } = await _roomy({ generator, seed, asked, searching: true })
			const [held] = await _read({ device: generator.device, parts: [[buffers[1]!, asked.length]] })
			for (const buffer of buffers) buffer.destroy()
			const answers = new Uint32Array(held!)
			for (let row = 0; row < some.length; row++) verdicts[from + row] = answers[row * 2]!
		}
		const found = new Set<number>()
		tries.forEach(({ at, attempt }, row) => {
			if (verdicts[row] !== 1 || found.has(at)) return
			attempts[at] = attempt
			found.add(at)
		})
		open = open.filter((at) => !found.has(at))
	}
	return attempts
}

async function generate({ generator, seed, systems }: GenerateParams): Promise<Batch> {
	const asked = _pack(systems, await _attempts({ generator, seed, systems }))
	const { used, buffers } = await _roomy({ generator, seed, asked, searching: false })
	const [heads, bodies, moons, belts] = await _read({
		device: generator.device,
		parts: [
			[buffers[2]!, systems.length * LAYOUT.SYSTEM],
			[buffers[3]!, used.bodies * LAYOUT.BODY],
			[buffers[4]!, used.moons * LAYOUT.MOON],
			[buffers[5]!, used.belts * LAYOUT.BELT],
		],
	})
	for (const buffer of buffers) buffer.destroy()
	return { count: systems.length, systems: heads!, bodies: bodies!, moons: moons!, belts: belts! }
}

export const GENERATOR = { MOST, create, generate }
