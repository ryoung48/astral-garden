import { MOON } from "@/model/moon"
import { BELTS } from "@/model/system/belts"
import { BODIES } from "@/model/system/bodies"
import { CONDITIONS } from "@/model/system/conditions"
import { HOMEWORLD } from "@/model/system/homeworld"
import { MOONS } from "@/model/system/moons"
import { REGIONS } from "@/model/system/regions"
import { ROGUE } from "@/model/system/rogue"
import { SLOTS } from "@/model/system/slots"
import type { Slots } from "@/model/system/slots/types"
import { SYSTEM_STARS } from "@/model/system/stars"
import type { AroundParams, CapacityParams, System, SystemRef } from "@/model/system/types"
import { WORLDS } from "@/model/system/worlds"
import { YOUTH } from "@/model/youth"
import { RANDOM } from "@/shared/random"

function _mostMoons({ kind, count }: Slots): number {
	let most = 0
	for (let slot = 0; slot < count; slot++) {
		if (kind[slot] === SLOTS.GIANT) most += MOON.MOST_PER_GIANT
		else if (kind[slot] === SLOTS.ROCKY) most += MOON.MOST_PER_ROCKY
	}
	return most
}

function _mostBodies({ slots, young }: CapacityParams): number {
	const trojans = slots.trojans.reduce((total, count) => total + count, 0)
	return slots.count * (young ? BODIES.MOST_PER_YOUNG_SLOT : 1) + trojans
}

function _around({ stars, seed, capital }: AroundParams): System {
	const stream = (stage: string) => RANDOM.create(RANDOM.seedToNumber(`${stage}:${seed}`))
	const regions = REGIONS.of(stars)
	const worlds = WORLDS.allocate({ rng: stream("world-type-counts"), stars, regions })
	const anomalies = SLOTS.rollAnomalies({ rng: stream("anomalous-orbits"), regions: regions.count, paired: regions.paired })
	const placed = Array.from({ length: regions.count }, (_, region) => {
		const around = regions.paired ? (regions.center[region] === REGIONS.BARYCENTER ? "binary:0" : `star:${regions.center[region]}`) : regions.center[region]
		const rng = (stage: string) => RANDOM.create(RANDOM.seedToNumber(`${stage}:${seed}:${around}`))
		return { rng, region, slots: SLOTS.place({ rng, stars, regions, region, worlds, anomalies, capital }) }
	})
	const capacity = placed.reduce(
		(sum, { region, slots }) => sum + _mostBodies({ slots, young: YOUTH.isYoung(CONDITIONS.sunlight({ stars, regions, region })) }),
		0,
	)
	const bodies = BODIES.create(capacity)
	const belts = BELTS.create(capacity)
	const moons = MOONS.create(placed.reduce((sum, { slots }) => sum + _mostMoons(slots), 0))
	for (const { rng, region, slots } of placed) BODIES.fill({ rng, stars, regions, region, slots, bodies, belts, moons })
	return { stars, bodies, belts, moons }
}

function generate(ref: SystemRef): System {
	const capital = ref.capital === true
	const stars = SYSTEM_STARS.roll(ref)
	const seed = SYSTEM_STARS.seedOf(ref)
	if (stars.count === 0) return ROGUE.generate({ stars, seed: String(seed) })
	let system = _around({ stars, seed: String(seed), capital })
	for (let attempt = 1; capital && !HOMEWORLD.thrives(system); attempt++) system = _around({ stars, seed: `${seed}:home:${attempt}`, capital })
	return system
}

export const SYSTEM = { generate }
