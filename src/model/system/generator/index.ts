import { LAYOUT } from "@/model/system/generator/layout"
import { PROGRAM } from "@/model/system/generator/program"
import type { Batch, GenerateParams, Generator, ReadParams, Room, Run, RunParams, Stage, Try } from "@/model/system/generator/types"
import { RANDOM } from "@/shared/random"
import { SPAN } from "@/shared/span"

const STAGES: Stage[] = ["stars", "places", "moons", "worlds"]
const PER_PLACE: Stage[] = ["moons", "worlds"]
const WORD = Uint32Array.BYTES_PER_ELEMENT
const JOB_WORDS = 8
const TRY_WORDS = 2
const GROUP_SIZE = 64
const CAPITAL_BIT = 2 ** 31
const TRIES_AT_ONCE = 32
const MOST_AT_ONCE = 8192
const ROOMIER = 1.25
const ROWS_PER_SYSTEM: Room = { bodies: 12, moons: 24, belts: 4 }
const LEAST_ROWS: Room = { bodies: 256, moons: 512, belts: 256 }
const ROOMS = ["bodies", "moons", "belts"] as const
const BINDINGS: GPUBufferBindingType[] = ["uniform", "storage", "storage", "storage", "storage", "storage", "storage"]
const TRIES = 1
const SYSTEMS = 2
const BODIES = 3
const MOONS = 4
const BELTS = 5

async function device(gpu: GPU): Promise<GPUDevice> {
	const adapter = await gpu.requestAdapter({ powerPreference: "high-performance" })
	if (!adapter) throw new Error("no graphics card with WebGPU was found")
	const { maxStorageBufferBindingSize, maxBufferSize } = adapter.limits
	return adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize, maxBufferSize } })
}

function create(device: GPUDevice): Generator {
	const layout = device.createBindGroupLayout({
		entries: BINDINGS.map((type, binding) => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { type } })),
	})
	const pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] })
	const compile = (stage: Stage) => {
		const module = device.createShaderModule({ code: PROGRAM.source(stage) })
		return device.createComputePipelineAsync({ layout: pipelineLayout, compute: { module, entryPoint: PROGRAM.ENTRY[stage] } })
	}
	const pipelines = Object.fromEntries(STAGES.map((stage) => [stage, compile(stage)])) as Generator["pipelines"]
	return { device, layout, pipelines }
}

async function _read({ device, parts }: ReadParams): Promise<ArrayBuffer[]> {
	const encoder = device.createCommandEncoder()
	const copies = parts.map(([from, words]) => {
		const copy = device.createBuffer({ size: Math.max(1, words) * WORD, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
		if (words > 0) encoder.copyBufferToBuffer(from, 0, copy, 0, words * WORD)
		return copy
	})
	device.queue.submit([encoder.finish()])
	await Promise.all(copies.map((copy) => copy.mapAsync(GPUMapMode.READ)))
	return copies.map((copy, part) => {
		const held = copy.getMappedRange().slice(0, parts[part]![1] * WORD)
		copy.destroy()
		return held
	})
}

function _pack(tries: Try[]): Uint32Array<ArrayBuffer> {
	const packed = new Uint32Array(tries.length * TRY_WORDS)
	tries.forEach(({ system, capital, attempt }, at) => {
		packed[at * TRY_WORDS] = system + (capital ? CAPITAL_BIT : 0)
		packed[at * TRY_WORDS + 1] = attempt
	})
	return packed
}

async function _runIn({ generator, seed, tries, stages, searching, room }: RunParams & { room: Room }): Promise<Run> {
	const { device, layout } = generator
	const pipelines = await Promise.all(stages.map((stage) => generator.pipelines[stage]))
	const storage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
	const make = (words: number, usage = storage) => device.createBuffer({ size: words * WORD, usage })
	const job = make(JOB_WORDS, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST)
	const counters = make(LAYOUT.COUNTERS.words + room.bodies)
	const groups = make(3, GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST)
	const buffers = [
		job,
		make(tries.length * TRY_WORDS),
		make(tries.length * LAYOUT.SYSTEM.words),
		make(room.bodies * LAYOUT.BODY.words),
		make(room.moons * LAYOUT.MOON.words),
		make(room.belts * LAYOUT.BELT.words),
		counters,
	]
	const galaxy = RANDOM.hash(`galaxy:${RANDOM.seedToNumber(seed)}:`)
	device.queue.writeBuffer(job, 0, Uint32Array.of(tries.length, galaxy, room.bodies, room.moons, room.belts, Number(searching)))
	device.queue.writeBuffer(buffers[TRIES]!, 0, _pack(tries))
	device.queue.writeBuffer(counters, 0, Uint32Array.of(0, 0, 0, 0, 0, 1, 1, 0))
	const bindGroup = device.createBindGroup({ layout, entries: buffers.map((buffer, binding) => ({ binding, resource: { buffer } })) })
	const encoder = device.createCommandEncoder()
	stages.forEach((stage, at) => {
		const perPlace = PER_PLACE.includes(stage)
		if (perPlace) encoder.copyBufferToBuffer(counters, LAYOUT.COUNTERS.groups * WORD, groups, 0, groups.size)
		const pass = encoder.beginComputePass()
		pass.setPipeline(pipelines[at]!)
		pass.setBindGroup(0, bindGroup)
		if (perPlace) pass.dispatchWorkgroupsIndirect(groups, 0)
		else pass.dispatchWorkgroups(Math.ceil(tries.length / GROUP_SIZE))
		pass.end()
	})
	device.queue.submit([encoder.finish()])
	const [held] = await _read({ device, parts: [[counters, ROOMS.length]] })
	const [bodies, moons, belts] = new Uint32Array(held!)
	groups.destroy()
	return { used: { bodies: bodies!, moons: moons!, belts: belts! }, buffers }
}

function _release({ buffers }: Run): void {
	for (const buffer of buffers) buffer.destroy()
}

async function _run(params: RunParams): Promise<Run> {
	const roomFor = (rows: (key: keyof Room) => number): Room => ({ bodies: rows("bodies"), moons: rows("moons"), belts: rows("belts") })
	let room = roomFor((key) => Math.max(LEAST_ROWS[key], params.stages.includes("places") ? params.tries.length * ROWS_PER_SYSTEM[key] : 0))
	for (;;) {
		const run = await _runIn({ ...params, room })
		const { used } = run
		if (ROOMS.every((key) => used[key] <= room[key])) return run
		_release(run)
		const held = room
		room = roomFor((key) => Math.max(held[key], Math.ceil(used[key] * ROOMIER)))
	}
}

async function _thriving({ generator, seed, tries }: Pick<RunParams, "generator" | "seed" | "tries">): Promise<Try[]> {
	const found: Try[] = []
	for (const { first, count } of SPAN.split({ total: tries.length, size: MOST_AT_ONCE })) {
		const some = tries.slice(first, first + count)
		const run = await _run({ generator, seed, tries: some, stages: STAGES, searching: true })
		const [held] = await _read({ device: generator.device, parts: [[run.buffers[TRIES]!, count * TRY_WORDS]] })
		_release(run)
		const verdicts = new Uint32Array(held!)
		found.push(...some.filter((_, at) => verdicts[at * TRY_WORDS] === 1))
	}
	return found
}

function _firstTries({ systems, homes }: GenerateParams): Try[] {
	const capitals = new Set(homes)
	return Array.from(systems, (system) => ({ system, capital: capitals.has(system), attempt: 0 }))
}

async function _settled(params: GenerateParams): Promise<Try[]> {
	const { generator, seed } = params
	const tries = _firstTries(params)
	let open = tries.filter(({ capital }) => capital)
	for (let first = 0; open.length > 0; first += TRIES_AT_ONCE) {
		const wanted = open.flatMap((one) => Array.from({ length: TRIES_AT_ONCE }, (_, step) => ({ ...one, attempt: first + step })))
		const best = new Map<number, number>()
		for (const { system, attempt } of await _thriving({ generator, seed, tries: wanted })) {
			if (!best.has(system)) best.set(system, attempt)
		}
		for (const one of open) one.attempt = best.get(one.system) ?? one.attempt
		open = open.filter(({ system }) => !best.has(system))
	}
	return tries
}

async function _collect(params: Omit<RunParams, "searching">): Promise<Batch> {
	const run = await _run({ ...params, searching: false })
	const { used, buffers } = run
	const [systems, bodies, moons, belts] = await _read({
		device: params.generator.device,
		parts: [
			[buffers[SYSTEMS]!, params.tries.length * LAYOUT.SYSTEM.words],
			[buffers[BODIES]!, used.bodies * LAYOUT.BODY.words],
			[buffers[MOONS]!, used.moons * LAYOUT.MOON.words],
			[buffers[BELTS]!, used.belts * LAYOUT.BELT.words],
		],
	})
	_release(run)
	return { systems: systems!, bodies: bodies!, moons: moons!, belts: belts! }
}

async function systems(params: GenerateParams): Promise<Batch> {
	return _collect({ ...params, tries: await _settled(params), stages: STAGES })
}

async function stars(params: GenerateParams): Promise<Batch> {
	return _collect({ ...params, tries: _firstTries(params), stages: ["stars"] })
}

export const GENERATOR = { MOST_AT_ONCE, device, create, stars, systems }
