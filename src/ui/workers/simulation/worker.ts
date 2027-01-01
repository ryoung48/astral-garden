import { WORLD } from "@/model/world"
import { GPU_WORLD } from "@/model/world/gpu"
import type { GpuWorld } from "@/model/world/gpu/types"
import type { World } from "@/model/world/types"
import type { SimulationCommand, SimulationMessage } from "@/ui/workers/simulation/types"

const TICK_MS = 100
const LONGEST_TICK_MS = 250

const scope = self as unknown as Worker
let world: World | null = null
let gpu: GpuWorld | null = null
let busy = false
let daysPerSecond = 0
let owed = 0
let published = 0
let last = performance.now()

function publish({ day, held, target, source, began, owner, log, logged, bodies }: World): void {
	const gained = log.slice(published, logged)
	const message: SimulationMessage = {
		day,
		held,
		target,
		source,
		began,
		bodies: published === 0 ? bodies : null,
		gained,
		gainedBy: Int16Array.from(gained, (system) => owner[system]!),
	}
	published = logged
	scope.postMessage(message)
}

scope.onmessage = async ({ data }: MessageEvent<SimulationCommand>) => {
	if (data.type === "pace") {
		daysPerSecond = data.daysPerSecond
		return
	}
	const created = WORLD.create(data)
	gpu = data.onGpu ? await GPU_WORLD.create({ world: created }) : null
	world = created
	published = 0
	publish(world)
}

setInterval(async () => {
	if (busy) return
	const now = performance.now()
	owed += (Math.min(now - last, LONGEST_TICK_MS) / 1000) * daysPerSecond
	last = now
	const days = Math.floor(owed)
	if (!world || days === 0) return
	owed -= days
	busy = true
	if (gpu) await gpu.advance(days)
	else WORLD.advance({ world, days })
	publish(world)
	busy = false
}, TICK_MS)
