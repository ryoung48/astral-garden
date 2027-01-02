import { MOON } from "@/model/moon"
import { BELTS } from "@/model/system/belts"
import { BODIES } from "@/model/system/bodies"
import { CONDITIONS } from "@/model/system/conditions"
import { HOMEWORLD } from "@/model/system/homeworld"
import { REGIONS } from "@/model/system/regions"
import { ROGUE } from "@/model/system/rogue"
import { ROOM } from "@/model/system/room"
import { SLOTS } from "@/model/system/slots"
import type { Slots } from "@/model/system/slots/types"
import { SYSTEM_STARS } from "@/model/system/stars"
import type { AroundParams, CapacityParams, GenerateParams, System } from "@/model/system/types"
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

function _mostBelts({ slots, young }: CapacityParams): number {
	return young ? slots.count : slots.kind.subarray(0, slots.count).filter((kind) => kind === SLOTS.BELT).length
}

function _mostBodies({ slots, young }: CapacityParams): number {
	const trojans = slots.trojans.reduce((total, count) => total + count, 0)
	return slots.count * (young ? BODIES.MOST_PER_YOUNG_SLOT : 1) + trojans
}

function _around({ stars, seed, capital, draft, room: held }: AroundParams): System {
	const stream = (stage: string) => RANDOM.create(RANDOM.seedToNumber(`${stage}:${seed}`))
	const regions = REGIONS.of(stars)
	const worlds = WORLDS.allocate({ rng: stream("world-type-counts"), stars, regions })
	const anomalies = SLOTS.rollAnomalies({ rng: stream("anomalous-orbits"), regions: regions.count, paired: regions.paired })
	const placed = Array.from({ length: regions.count }, (_, region) => {
		const around = regions.paired ? (regions.center[region] === REGIONS.BARYCENTER ? "binary:0" : `star:${regions.center[region]}`) : regions.center[region]
		const rng = (stage: string) => RANDOM.create(RANDOM.seedToNumber(`${stage}:${seed}:${around}`))
		return { rng, region, slots: SLOTS.place({ rng, stars, regions, region, worlds, anomalies, capital }) }
	})
	let mostBodies = 0
	let mostBelts = 0
	for (const { region, slots } of placed) {
		const held = { slots, young: YOUTH.isYoung(CONDITIONS.sunlight({ stars, regions, region })) }
		mostBodies += _mostBodies(held)
		mostBelts += _mostBelts(held)
	}
	const mostMoons = placed.reduce((sum, { slots }) => sum + _mostMoons(slots), 0)
	const room = ROOM.clear({ room: held, capacities: { bodies: mostBodies + mostBelts * BELTS.MOST_ASTEROIDS, belts: mostBelts, moons: mostMoons } })
	for (const { rng, region, slots } of placed) BODIES.fill({ rng, stars, regions, region, slots, draft, ...room })
	if (!draft) BODIES.addAsteroids({ rng: stream("asteroids"), climates: stream("asteroid-climates"), stars, regions, ...room })
	return { stars, ...room }
}

function _aroundCapital({ room = ROOM.create(), ...params }: Omit<AroundParams, "capital" | "draft">): System {
	for (let attempt = 0; ; attempt++) {
		const around = { ...params, room, seed: attempt === 0 ? params.seed : `${params.seed}:home:${attempt}`, capital: true }
		if (!HOMEWORLD.thrives(_around({ ...around, draft: true }))) continue
		const system = _around({ ...around, draft: false })
		if (HOMEWORLD.thrives(system)) return system
	}
}

function generate({ room, ...ref }: GenerateParams): System {
	const stars = SYSTEM_STARS.roll(ref)
	const seed = String(SYSTEM_STARS.seedOf(ref))
	if (stars.count === 0) return ROGUE.generate({ stars, seed, room })
	return ref.capital ? _aroundCapital({ stars, seed, room }) : _around({ stars, seed, room, capital: false, draft: false })
}

export const SYSTEM = { generate }
