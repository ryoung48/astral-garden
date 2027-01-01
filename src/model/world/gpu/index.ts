import { CLAIM } from "@/model/claim"
import type { GpuWorld, GpuWorldParams } from "@/model/world/gpu/types"

const GROUP = 64
const FIELDS = 8
const FEWEST_STEPS = 16
const MOST_STEPS = 512
const NEVER = 0xffffffff
const CONTROL_WORDS = 8

const SHADER = /* wgsl */ `
const NEVER = 0xffffffffu;
const OPEN = 1u;
const HELD = 2u;
const EMPTY = 3u;
const TARGET = 0u;
const SOURCE = 1u;
const BEGAN = 2u;
const FINISH = 3u;
const HOLDINGS = 4u;
const STATE = 5u;
const NEAREST = 6u;
const FROM = 7u;

struct Control { day: u32, goal: u32, picking: atomic<u32>, open: atomic<u32>, next: atomic<u32>, idle: u32, commit: u32, spare: u32 }

@group(0) @binding(0) var<storage, read> graph: array<u32>;
@group(0) @binding(1) var<storage, read_write> systems: array<atomic<u32>>;
@group(0) @binding(2) var<storage, read_write> nations: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> control: Control;
@group(1) @binding(0) var<storage, read_write> scans: array<u32, 3>;

fn systemCount() -> u32 { return graph[0]; }
fn nationCount() -> u32 { return graph[1]; }
fn coordinate(system: u32, axis: u32) -> i32 { return bitcast<i32>(graph[2u + 2u * system + axis]); }
fn offsetAt(system: u32) -> u32 { return graph[2u + 2u * systemCount() + system]; }
fn laneAt(index: u32) -> u32 { return graph[3u + 3u * systemCount() + index]; }
fn bodiesAt(system: u32) -> u32 { return graph[3u + 3u * systemCount() + offsetAt(systemCount()) + system]; }
fn homeAt(nation: u32) -> u32 { return graph[3u + 4u * systemCount() + offsetAt(systemCount()) + nation]; }
fn field(nation: u32, which: u32) -> u32 { return which * nationCount() + nation; }

fn ownerOf(system: u32) -> u32 { return atomicLoad(&systems[system]); }
fn reservedAt(system: u32) -> u32 { return systemCount() + system; }
fn holderAt(system: u32) -> u32 { return 2u * systemCount() + system; }

fn eligible(system: u32, nation: u32) -> bool {
	return ownerOf(system) == NEVER && atomicLoad(&systems[reservedAt(system)]) == 0u && atomicLoad(&systems[holderAt(system)]) >= nation;
}

fn distanceTo(system: u32, nation: u32) -> u32 {
	let home = homeAt(nation);
	let dx = u32(abs(coordinate(system, 0u) - coordinate(home, 0u)));
	let dy = u32(abs(coordinate(system, 1u) - coordinate(home, 1u)));
	return dx * dx + dy * dy;
}

@compute @workgroup_size(1)
fn startStep() {
	control.idle = select(0u, 1u, atomicLoad(&control.picking) == 0u);
	atomicStore(&control.next, NEVER);
}

@compute @workgroup_size(${GROUP})
fn findDay(@builtin(global_invocation_id) id: vec3<u32>) {
	if (control.idle == 1u && id.x < nationCount()) { atomicMin(&control.next, atomicLoad(&nations[field(id.x, FINISH)])); }
}

@compute @workgroup_size(1)
fn setDay() {
	if (control.idle == 1u) { control.day = min(atomicLoad(&control.next), control.goal); }
}

@compute @workgroup_size(${GROUP})
fn finish(@builtin(global_invocation_id) id: vec3<u32>) {
	let nation = id.x;
	if (control.idle == 0u || nation >= nationCount() || atomicLoad(&nations[field(nation, FINISH)]) != control.day) { return; }
	let system = atomicLoad(&nations[field(nation, TARGET)]);
	atomicStore(&systems[system], nation);
	atomicStore(&systems[reservedAt(system)], 0u);
	atomicAdd(&nations[field(nation, HOLDINGS)], 1u);
	atomicStore(&nations[field(nation, STATE)], OPEN);
	atomicAdd(&control.picking, 1u);
}

@compute @workgroup_size(${GROUP})
fn startRound(@builtin(global_invocation_id) id: vec3<u32>) {
	if (id.x >= nationCount()) { return; }
	atomicStore(&nations[field(id.x, NEAREST)], NEVER);
	atomicStore(&nations[field(id.x, FROM)], NEVER);
}

@compute @workgroup_size(1)
fn sizeScans() {
	scans[0] = select(0u, (systemCount() + ${GROUP - 1}u) / ${GROUP}u, atomicLoad(&control.picking) > 0u);
	scans[1] = 1u;
	scans[2] = 1u;
	atomicStore(&control.open, 0u);
}

fn scan(system: u32, bySource: bool) {
	if (system >= systemCount()) { return; }
	let nation = ownerOf(system);
	if (nation == NEVER || atomicLoad(&nations[field(nation, STATE)]) != OPEN) { return; }
	for (var i = offsetAt(system); i < offsetAt(system + 1u); i++) {
		let next = laneAt(i);
		if (!eligible(next, nation)) { continue; }
		let distance = distanceTo(next, nation);
		if (!bySource) {
			atomicMin(&nations[field(nation, NEAREST)], distance);
		} else if (distance == atomicLoad(&nations[field(nation, NEAREST)])) {
			atomicMin(&nations[field(nation, FROM)], system);
		}
	}
}

@compute @workgroup_size(${GROUP})
fn scanDistance(@builtin(global_invocation_id) id: vec3<u32>) { scan(id.x, false); }

@compute @workgroup_size(${GROUP})
fn scanSource(@builtin(global_invocation_id) id: vec3<u32>) { scan(id.x, true); }

@compute @workgroup_size(${GROUP})
fn propose(@builtin(global_invocation_id) id: vec3<u32>) {
	let nation = id.x;
	if (nation >= nationCount() || atomicLoad(&nations[field(nation, STATE)]) != OPEN) { return; }
	let source = atomicLoad(&nations[field(nation, FROM)]);
	atomicStore(&nations[field(nation, SOURCE)], source);
	atomicStore(&nations[field(nation, TARGET)], NEVER);
	if (source == NEVER) {
		atomicStore(&nations[field(nation, STATE)], EMPTY);
		return;
	}
	let nearest = atomicLoad(&nations[field(nation, NEAREST)]);
	for (var i = offsetAt(source); i < offsetAt(source + 1u); i++) {
		let next = laneAt(i);
		if (!eligible(next, nation) || distanceTo(next, nation) != nearest) { continue; }
		atomicStore(&nations[field(nation, TARGET)], next);
		atomicStore(&nations[field(nation, STATE)], HELD);
		atomicMin(&systems[holderAt(next)], nation);
		return;
	}
}

@compute @workgroup_size(${GROUP})
fn settle(@builtin(global_invocation_id) id: vec3<u32>) {
	let nation = id.x;
	if (nation >= nationCount()) { return; }
	let state = atomicLoad(&nations[field(nation, STATE)]);
	if (state == HELD && atomicLoad(&systems[holderAt(atomicLoad(&nations[field(nation, TARGET)]))]) != nation) {
		atomicStore(&nations[field(nation, STATE)], OPEN);
		atomicAdd(&control.open, 1u);
	} else if (state == OPEN) {
		atomicAdd(&control.open, 1u);
	}
}

@compute @workgroup_size(1)
fn decide() {
	control.commit = select(0u, 1u, atomicLoad(&control.picking) > 0u && atomicLoad(&control.open) == 0u);
}

@compute @workgroup_size(${GROUP})
fn commit(@builtin(global_invocation_id) id: vec3<u32>) {
	let nation = id.x;
	if (control.commit == 0u || nation >= nationCount()) { return; }
	let state = atomicLoad(&nations[field(nation, STATE)]);
	if (state == 0u) { return; }
	atomicStore(&nations[field(nation, BEGAN)], control.day);
	atomicStore(&nations[field(nation, STATE)], 0u);
	if (state == EMPTY) {
		atomicStore(&nations[field(nation, FINISH)], NEVER);
		return;
	}
	let system = atomicLoad(&nations[field(nation, TARGET)]);
	atomicStore(&systems[reservedAt(system)], 1u);
	atomicStore(&nations[field(nation, FINISH)], control.day + bodiesAt(system) * ${CLAIM.SURVEY_DAYS_PER_BODY}u + ${CLAIM.OUTPOST_DAYS}u);
}

@compute @workgroup_size(1)
fn endStep() {
	if (control.commit == 1u) { atomicStore(&control.picking, 0u); }
}
`

const STEP = [
	{ entry: "startStep", over: "one" },
	{ entry: "findDay", over: "nations" },
	{ entry: "setDay", over: "one" },
	{ entry: "finish", over: "nations" },
	{ entry: "startRound", over: "nations" },
	{ entry: "sizeScans", over: "one" },
	{ entry: "scanDistance", over: "scans" },
	{ entry: "scanSource", over: "scans" },
	{ entry: "propose", over: "nations" },
	{ entry: "settle", over: "nations" },
	{ entry: "decide", over: "one" },
	{ entry: "commit", over: "nations" },
	{ entry: "endStep", over: "one" },
] as const

async function create({ world }: GpuWorldParams): Promise<GpuWorld> {
	const adapter = await navigator.gpu?.requestAdapter()
	if (!adapter) throw new Error("this browser has no WebGPU adapter")
	const device = await adapter.requestDevice()
	const { galaxy } = world
	const { systemCount, positions, laneAdjOffset, laneAdjList, homes } = galaxy
	const nationCount = homes.length

	const graphData = new Uint32Array(3 + 4 * systemCount + laneAdjList.length + nationCount)
	graphData.set([systemCount, nationCount])
	for (let i = 0; i < positions.length; i++) graphData[2 + i] = CLAIM.grid(positions[i]!) >>> 0
	graphData.set(laneAdjOffset, 2 + 2 * systemCount)
	graphData.set(laneAdjList, 3 + 3 * systemCount)
	graphData.set(world.bodies, 3 + 3 * systemCount + laneAdjList.length)
	graphData.set(homes, 3 + 4 * systemCount + laneAdjList.length)

	const systemData = new Uint32Array(3 * systemCount).fill(NEVER)
	for (let system = 0; system < systemCount; system++) {
		systemData[system] = world.owner[system]! >>> 0
		systemData[systemCount + system] = world.reserved[system]!
	}

	const nationData = new Uint32Array(FIELDS * nationCount)
	for (let nation = 0; nation < nationCount; nation++) {
		const target = world.target[nation]!
		nationData[nation] = target >>> 0
		nationData[nationCount + nation] = world.source[nation]! >>> 0
		nationData[2 * nationCount + nation] = world.began[nation]!
		nationData[3 * nationCount + nation] = target === CLAIM.NONE ? NEVER : world.began[nation]! + CLAIM.totalDays(world.bodies[target]!)
		nationData[4 * nationCount + nation] = world.held[nation]!
	}

	const filled = (data: Uint32Array<ArrayBuffer>, usage: number) => {
		const made = device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST })
		device.queue.writeBuffer(made, 0, data)
		return made
	}
	const storage = GPUBufferUsage.STORAGE
	const graph = filled(graphData, storage)
	const systems = filled(systemData, storage | GPUBufferUsage.COPY_SRC)
	const nations = filled(nationData, storage | GPUBufferUsage.COPY_SRC)
	const controlData = new Uint32Array(CONTROL_WORDS)
	controlData[0] = world.day
	const control = filled(controlData, storage | GPUBufferUsage.COPY_SRC)
	const scans = device.createBuffer({ size: 12, usage: storage | GPUBufferUsage.INDIRECT })
	const readable = GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
	const controlRead = device.createBuffer({ size: control.size, usage: readable })
	const stateRead = device.createBuffer({ size: systemCount * 4 + nations.size, usage: readable })

	const layout = (types: GPUBufferBindingType[]) =>
		device.createBindGroupLayout({ entries: types.map((type, binding) => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { type } })) })
	const shared = layout(["read-only-storage", "storage", "storage", "storage"])
	const sizing = layout(["storage"])
	const group = (of: GPUBindGroupLayout, buffers: GPUBuffer[]) =>
		device.createBindGroup({ layout: of, entries: buffers.map((bound, binding) => ({ binding, resource: { buffer: bound } })) })
	const sharedGroup = group(shared, [graph, systems, nations, control])
	const sizingGroup = group(sizing, [scans])
	const module = device.createShaderModule({ code: SHADER })
	const plain = device.createPipelineLayout({ bindGroupLayouts: [shared] })
	const withScans = device.createPipelineLayout({ bindGroupLayouts: [shared, sizing] })
	const pipelines = STEP.map(({ entry }) =>
		device.createComputePipeline({ layout: entry === "sizeScans" ? withScans : plain, compute: { module, entryPoint: entry } }),
	)
	const nationGroups = Math.ceil(nationCount / GROUP)
	let steps = FEWEST_STEPS

	async function run(goal: number): Promise<{ done: boolean }> {
		device.queue.writeBuffer(control, 4, Uint32Array.of(goal))
		const encoder = device.createCommandEncoder()
		const pass = encoder.beginComputePass()
		pass.setBindGroup(0, sharedGroup)
		for (let step = 0; step < steps; step++) {
			for (const [index, { entry, over }] of STEP.entries()) {
				pass.setPipeline(pipelines[index]!)
				if (entry === "sizeScans") pass.setBindGroup(1, sizingGroup)
				if (over === "scans") pass.dispatchWorkgroupsIndirect(scans, 0)
				else pass.dispatchWorkgroups(over === "one" ? 1 : nationGroups)
			}
		}
		pass.end()
		encoder.copyBufferToBuffer(control, 0, controlRead, 0, control.size)
		device.queue.submit([encoder.finish()])
		await controlRead.mapAsync(GPUMapMode.READ)
		const [day, , picking] = new Uint32Array(controlRead.getMappedRange())
		const done = day === goal && picking === 0
		controlRead.unmap()
		return { done }
	}

	async function pull(): Promise<void> {
		const encoder = device.createCommandEncoder()
		encoder.copyBufferToBuffer(systems, 0, stateRead, 0, systemCount * 4)
		encoder.copyBufferToBuffer(nations, 0, stateRead, systemCount * 4, nations.size)
		device.queue.submit([encoder.finish()])
		await stateRead.mapAsync(GPUMapMode.READ)
		const mapped = stateRead.getMappedRange()
		const owners = new Uint32Array(mapped, 0, systemCount)
		const fields = new Int32Array(mapped, systemCount * 4, FIELDS * nationCount)
		for (let system = 0; system < systemCount; system++) {
			if (world.owner[system] !== CLAIM.NONE || owners[system] === NEVER) continue
			world.owner[system] = owners[system]!
			world.log[world.logged++] = system
		}
		world.target.set(fields.subarray(0, nationCount))
		world.source.set(fields.subarray(nationCount, 2 * nationCount))
		world.began.set(fields.subarray(2 * nationCount, 3 * nationCount))
		world.held.set(fields.subarray(4 * nationCount, 5 * nationCount))
		stateRead.unmap()
	}

	return {
		async advance(days) {
			const goal = world.day + days
			let rounds = 0
			while (!(await run(goal)).done) {
				rounds++
				steps = Math.min(MOST_STEPS, steps * 2)
			}
			world.day = goal
			await pull()
			if (rounds === 0) steps = Math.max(FEWEST_STEPS, Math.ceil(steps / 2))
		},
		dispose: () => device.destroy(),
	}
}

export const GPU_WORLD = { create }
