import { WORLD } from "@/model/world"
import type { World } from "@/model/world/types"
import type { SimulationCommand, SimulationMessage } from "@/ui/workers/simulation/types"

const TICK_MS = 100
const LONGEST_TICK_MS = 250

const scope = self as unknown as Worker
let world: World | null = null
let daysPerSecond = 0
let owed = 0
let published = 0
let last = performance.now()

function publish({ day, held, target, source, began, owner, order, log, logged, bodies }: World): void {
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
		gainedOrder: Uint32Array.from(gained, (system) => order[system]!),
	}
	published = logged
	scope.postMessage(message)
}

scope.onmessage = ({ data }: MessageEvent<SimulationCommand>) => {
	if (data.type === "pace") {
		daysPerSecond = data.daysPerSecond
		return
	}
	world = WORLD.create(data)
	published = 0
	publish(world)
}

setInterval(() => {
	const now = performance.now()
	owed += (Math.min(now - last, LONGEST_TICK_MS) / 1000) * daysPerSecond
	last = now
	const days = Math.floor(owed)
	if (!world || days === 0) return
	owed -= days
	WORLD.advance({ world, days })
	publish(world)
}, TICK_MS)
