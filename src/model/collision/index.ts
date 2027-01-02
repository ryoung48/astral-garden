import { ATMOSPHERE } from "@/model/atmosphere"
import { CLIMATE } from "@/model/climate"
import type { Collision, HappensParams } from "@/model/collision/types"
import { PLANET } from "@/model/planet"
import type { Mix, PlanetBulk, PlanetType } from "@/model/planet/types"
import type { World } from "@/model/system/entities/types"
import { RANDOM } from "@/shared/random"
import type { Rng } from "@/shared/random/types"

const ODDS = 1 / 1000
const TYPES: PlanetType[] = [
	"rockball",
	"snowball",
	"meltball",
	"hebean",
	"geo-tidal",
	"geo-cyclic",
	"jani-lithic",
	"arid",
	"oceanic",
	"tectonic",
	"telluric",
	"vesperian",
]
const COLLIDES = new Set(TYPES.map(PLANET.type))
const TELLURIC = PLANET.type("telluric")
const ICY_BELOW = 200
const PARTNERS = {
	icy: PLANET.mix(["snowball", 2], ["rockball", 1]),
	bare: PLANET.mix(["rockball", 1]),
	wet: PLANET.mix(["tectonic", 2], ["oceanic", 1], ["arid", 2]),
	dry: PLANET.mix(["arid", 2], ["rockball", 1]),
	veiled: PLANET.mix(["telluric", 2], ["rockball", 1]),
}
const WATER: Partial<Record<PlanetType, { min: number; max: number }>> = {
	arid: { min: 0.03, max: 0.25 },
	tectonic: { min: 0.35, max: 0.75 },
	oceanic: { min: 0.85, max: 1 },
}
const AIRLESS = new Set([PLANET.type("rockball"), PLANET.type("snowball")])
const SIZE = { min: 0.5, max: 0.85 }
const DENSITY = { min: 0.85, max: 1.15 }
const SUNK = { min: 0.35, max: 0.6 }
const SHOCK = 1000
const TOWARD = { min: 0.1, max: 0.45 }

function _mix({ type, air, water, surface }: World): Mix {
	if (type === TELLURIC) return PARTNERS.veiled
	if (air <= ATMOSPHERE.TRACE) return surface < ICY_BELOW ? PARTNERS.icy : PARTNERS.bare
	return water > 0 ? PARTNERS.wet : PARTNERS.dry
}

function _stream({ mass, diameter }: PlanetBulk): Rng {
	return RANDOM.create(RANDOM.seedToNumber(`collision:${PLANET.seedOf({ mass, diameter })}`))
}

function shock({ size }: Collision): number {
	return SHOCK * size
}

function happens({ type, sapient, ...bulk }: HappensParams): boolean {
	return !sapient && COLLIDES.has(type) && _stream(bulk).random() < ODDS
}

function of(world: World): Collision {
	const rng = _stream(world)
	rng.random()
	const type = PLANET.pick({ rng, mix: _mix(world) })
	const size = rng.uniform(SIZE)
	const diameter = Math.fround(world.diameter * size)
	const mass = PLANET.massOf({ diameter, density: PLANET.densityOf(world) * rng.uniform(DENSITY) })
	const wet = WATER[PLANET.TYPES[type]!]
	const water = wet && world.water > 0 ? rng.uniform(wet) : 0
	const bare = AIRLESS.has(type) && { air: ATMOSPHERE.VACUUM, pressure: 0 }
	return {
		partner: { ...world, ...bare, type, diameter, mass, water, frozen: PLANET.freezes(type) && world.hottest < CLIMATE.FREEZING[world.chemistry]! },
		size,
		apart: 1 + size * rng.uniform(SUNK),
		angle: rng.random() * 2 * Math.PI,
		toward: rng.uniform(TOWARD),
	}
}

export const COLLISION = { happens, of, shock }
