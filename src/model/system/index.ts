import { MOON } from "@/model/moon"
import { BELTS } from "@/model/system/belts"
import { BODIES } from "@/model/system/bodies"
import { MOONS } from "@/model/system/moons"
import { REGIONS } from "@/model/system/regions"
import { SLOTS } from "@/model/system/slots"
import { SYSTEM_STARS } from "@/model/system/stars"
import type { System, SystemRef } from "@/model/system/types"
import { WORLDS } from "@/model/system/worlds"
import { RANDOM } from "@/shared/random"

function generate(ref: SystemRef): System {
	const seed = SYSTEM_STARS.seedOf(ref)
	const stream = (stage: string) => RANDOM.create(RANDOM.seedToNumber(`${stage}:${seed}`))
	const stars = SYSTEM_STARS.roll(ref)
	const regions = REGIONS.of(stars)
	const worlds = WORLDS.allocate({ rng: stream("world-type-counts"), stars, regions })
	const anomalies = SLOTS.rollAnomalies({ rng: stream("anomalous-orbits"), regions: regions.count, paired: regions.paired })
	const placed = Array.from({ length: regions.count }, (_, region) => {
		const around = regions.paired ? (regions.center[region] === REGIONS.BARYCENTER ? "binary:0" : `star:${regions.center[region]}`) : regions.center[region]
		const rng = (stage: string) => RANDOM.create(RANDOM.seedToNumber(`${stage}:${seed}:${around}`))
		return { rng, region, slots: SLOTS.place({ rng, stars, regions, region, worlds, anomalies }) }
	})
	const capacity = placed.reduce((sum, { slots }) => sum + slots.count + slots.trojans.reduce((total, count) => total + count, 0), 0)
	const bodies = BODIES.create(capacity)
	const belts = BELTS.create(capacity)
	const moons = MOONS.create(capacity * MOON.MOST_PER_PLANET)
	for (const { rng, region, slots } of placed) BODIES.fill({ rng, stars, regions, region, slots, bodies, belts, moons })
	return { stars, bodies, belts, moons }
}

function name(system: number): string {
	return `System ${system + 1}`
}

export const SYSTEM = { generate, name }
