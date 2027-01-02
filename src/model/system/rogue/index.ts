import { ATMOSPHERE } from "@/model/atmosphere"
import type { Sunlight } from "@/model/climate/types"
import { MOON } from "@/model/moon"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { SPECTRUM } from "@/model/star/spectrum"
import { BELTS } from "@/model/system/belts"
import { BODIES } from "@/model/system/bodies"
import { CONDITIONS } from "@/model/system/conditions"
import { MOONS } from "@/model/system/moons"
import type { Build, GenerateParams } from "@/model/system/rogue/types"
import type { System } from "@/model/system/types"
import { DICE } from "@/shared/dice"
import { RANDOM } from "@/shared/random"
import type { Rng } from "@/shared/random/types"

const ROCKY = 3
const ODDS = Float64Array.of(3, 2, 1, 4)
const LARGE_ROCKY_SIZE = 9
const ENVELOPE_CHANCE = 0.5
const AGE = { min: 1, max: 13 }
const NOWHERE = Number.POSITIVE_INFINITY

function _build(rng: Rng): Build {
	const pick = rng.weighted(ODDS)
	if (pick !== ROCKY) return { kind: PLANET.JOVIAN, size: PLANET.SMALL_JOVIAN + pick, type: PLANET.ANY_TYPE }
	const kind = PLANET.TERRESTRIAL
	return { kind, size: LARGE_ROCKY_SIZE + DICE.one(rng), type: PLANET.rollType({ rng, zone: ORBIT.OUTER, kind, scorched: false }) }
}

function generate({ stars, seed }: GenerateParams): System {
	const stream = (stage: string) => RANDOM.create(RANDOM.seedToNumber(`rogue-${stage}:${seed}`))
	const rng = stream("planet")
	const climates = stream("climate")
	const bodies = BODIES.create(1)
	const moons = MOONS.create(MOON.MOST_PER_GIANT)
	const { kind, size, type } = _build(rng)
	const sun: Sunlight = {
		luminosity: 0,
		mass: 0,
		age: rng.uniform(AGE),
		spectral: SPECTRUM.Y,
		protostar: false,
		primordial: false,
		irradiated: false,
	}
	const planet = PLANET.roll({ rng, kind, size, type, scorched: false, axis: NOWHERE, luminosity: sun.luminosity, age: sun.age })
	bodies.count = 1
	bodies.kind[0] = kind
	bodies.type[0] = planet.type
	bodies.size[0] = size
	bodies.diameter[0] = planet.diameter
	bodies.mass[0] = planet.mass
	bodies.age[0] = sun.age
	bodies.material[0] = planet.material
	bodies.axis[0] = NOWHERE
	bodies.years[0] = NOWHERE

	const parent = { kind, size, diameter: planet.diameter, mass: planet.mass }
	const around = stream("moons")
	const count = MOON.rollCount({ rng: around, size, crowded: true })
	MOONS.add({ rng: around, climates, moons, body: 0, parent, count, axis: NOWHERE, eccentricity: 0, sun, scorched: false })
	const skies = stream("envelope")
	const envelope = kind !== PLANET.JOVIAN && skies.random() < ENVELOPE_CHANCE ? ATMOSPHERE.primordial(skies) : undefined
	CONDITIONS.planet({ rng: climates, sun, bodies, moons, body: 0, firstMoon: 0, scorched: false, envelope })
	return { stars, bodies, belts: BELTS.create(0), moons }
}

export const ROGUE = { generate }
