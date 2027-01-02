import { COMPANION } from "@/model/star/companion"
import type { CompanionType } from "@/model/star/companion/types"
import { REMNANT } from "@/model/star/remnant"
import { SPECTRUM } from "@/model/star/spectrum"
import type { PairRef, RollParams, StarRef } from "@/model/star/types"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"

const PRIMARY = 0
const EPISTELLAR = 1
const INNER = 2
const OUTER = 3
const DISTANT = 4
const NO_PARENT = -1

const AU_PER_SOLAR_RADIUS = 1.3914e9 / 1.496e11 / 2
const SUN_KELVIN = 5772
const EXOTIC_CHANCE = 0.05
const EXOTIC_TYPES = Uint8Array.of(SPECTRUM.L, SPECTRUM.T, SPECTRUM.Y, SPECTRUM.WHITE_DWARF, SPECTRUM.NEUTRON_STAR, SPECTRUM.BLACK_HOLE)
const EXOTIC_ODDS = Float64Array.of(0.1 / 3, 0.1 / 3, 0.1 / 3, 0.5, 0.1, 0.1)
const COOLEST_SUBTYPE = 5
const OLDEST = 14
const SETTLED_AGE = 3
const SETTLED_MAX_AGE = 8
const YOUNG_CHANCE = 0.01
const PROTOSTAR_SHARE = 0.25
const PROTOSTAR_AGE = 0.01
const PROTOSTAR_MAX_MASS = 8
const PRIMORDIAL_AGE = 0.1

function _share(rng: Rng): number {
	return rng.uniform({ min: 0.1, max: 0.9 })
}

function _capAge({ rng, age }: { rng: Rng; age: number }): number {
	return age > OLDEST ? rng.uniform({ min: OLDEST - 1, max: OLDEST }) : age
}

function _sinceDeath({ rng, mass }: { rng: Rng; mass: number }): number {
	return DICE.one(rng) * 2 + DICE.roll({ rng, count: 2, sides: 3 }) * mass - 2 + _share(rng)
}

function _primaryType({ rng, sunlike }: RollParams): CompanionType {
	if (sunlike) return { ...SPECTRUM.rollSunlike(rng), fixedMass: 0, massShare: 1 }
	let type = SPECTRUM.roll(rng)
	if (rng.random() > 1 - EXOTIC_CHANCE) {
		const spectral = EXOTIC_TYPES[rng.weighted(EXOTIC_ODDS)]!
		type = REMNANT.type({ rng, spectral })
	}
	return { ...type, fixedMass: 0, massShare: 1 }
}

function _primaryAge({ rng, stars, star, sunlike }: RollParams): number {
	const type = { spectral: stars.spectral[star]!, luminosityClass: stars.luminosityClass[star]!, subtype: stars.subtype[star]! }
	const mass = stars.mass[star]!
	const remnant = SPECTRUM.isRemnant(type.spectral)
	let age = DICE.one(rng) * 2 + DICE.roll({ rng, count: 1, sides: 3 }) - 2 + _share(rng)
	const lifespan = 10 / SPECTRUM.mass({ ...type, luminosityClass: SPECTRUM.V }) ** 2.5
	if (sunlike) return rng.uniform({ min: SETTLED_AGE, max: Math.min(SETTLED_MAX_AGE, lifespan) })
	if (mass > 0.9 && !remnant) age = lifespan * _share(rng)
	const subgiantSpan = lifespan / (4 + SPECTRUM.mass({ ...type, luminosityClass: SPECTRUM.IV }))
	if (type.luminosityClass === SPECTRUM.IV) age = lifespan + subgiantSpan * _share(rng)
	if (type.luminosityClass === SPECTRUM.III) age = lifespan + subgiantSpan + (lifespan / (10 * mass ** 3)) * _share(rng)
	if (remnant) age += _sinceDeath({ rng, mass })
	const unevolved = type.luminosityClass === SPECTRUM.V || type.luminosityClass === SPECTRUM.VI
	if (!remnant && unevolved && rng.random() < YOUNG_CHANCE) {
		age = rng.random() < PROTOSTAR_SHARE ? PROTOSTAR_AGE / DICE.roll({ rng, count: 2, sides: 10 }) : rng.uniform({ min: PROTOSTAR_AGE, max: PRIMORDIAL_AGE })
	}
	return _capAge({ rng, age })
}

function _companionAge({ rng, stars, star }: RollParams): number {
	const mass = stars.mass[star]!
	if (!SPECTRUM.isRemnant(stars.spectral[star]!)) return stars.age[stars.parent[star]!]!
	const age = (10 / mass ** 2.5) * _share(rng)
	return _capAge({ rng, age: age + _sinceDeath({ rng, mass }) })
}

function radius({ stars, star }: StarRef): number {
	return stars.diameter[star]! * AU_PER_SOLAR_RADIUS
}

function roll(params: RollParams): void {
	const { rng, stars, star } = params
	const parent = stars.parent[star]!
	const alone = parent === NO_PARENT
	const type = alone
		? _primaryType(params)
		: COMPANION.roll({
				rng,
				close: stars.role[star] === EPISTELLAR,
				parent: {
					spectral: stars.spectral[parent]!,
					luminosityClass: stars.luminosityClass[parent]!,
					subtype: stars.subtype[parent]!,
					mass: stars.mass[parent]!,
				},
			})
	const { spectral, fixedMass, massShare } = type
	if (spectral === SPECTRUM.Y && type.subtype > COOLEST_SUBTYPE) type.subtype = rng.randint({ min: 0, max: COOLEST_SUBTYPE })
	const remnant = SPECTRUM.isRemnant(spectral)
	const rolledMass = () =>
		remnant ? REMNANT.mass({ rng, spectral, parentMass: alone ? Number.POSITIVE_INFINITY : stars.mass[parent]! }) : SPECTRUM.mass(type) * massShare
	const mass = fixedMass || rolledMass()
	const temperature = remnant ? REMNANT.temperature({ rng, spectral, mass }) : SPECTRUM.temperature(type)
	const diameter = remnant ? REMNANT.diameter({ rng, spectral, mass }) : SPECTRUM.diameter(type) * massShare
	stars.spectral[star] = spectral
	stars.luminosityClass[star] = type.luminosityClass
	stars.subtype[star] = type.subtype
	stars.mass[star] = mass
	stars.temperature[star] = temperature
	stars.diameter[star] = diameter
	stars.luminosity[star] = spectral === SPECTRUM.BLACK_HOLE ? REMNANT.diskLuminosity(rng) : diameter ** 2 * (temperature / SUN_KELVIN) ** 4
	stars.cleared[star] = Math.max(SPECTRUM.cleared(type), radius({ stars, star }))
	stars.age[star] = alone ? _primaryAge(params) : _companionAge(params)
}

function _lobeFloor({ stars, a, b }: PairRef): number {
	const ratio = stars.mass[a]! / stars.mass[b]!
	const share = (0.49 * ratio ** (2 / 3)) / (0.6 * ratio ** (2 / 3) + Math.log(1 + Math.cbrt(ratio)))
	return radius({ stars, star: a }) / share
}

function closestPass({ stars, a, b }: PairRef): number {
	return Math.max(_lobeFloor({ stars, a, b }), _lobeFloor({ stars, a: b, b: a }))
}

function isProtostar({ stars, star }: StarRef): boolean {
	return stars.age[star]! < PROTOSTAR_AGE && stars.mass[star]! < PROTOSTAR_MAX_MASS
}

function isPrimordial({ stars, star }: StarRef): boolean {
	return stars.age[star]! < PRIMORDIAL_AGE && !isProtostar({ stars, star })
}

export const STAR = { PRIMARY, EPISTELLAR, INNER, OUTER, DISTANT, NO_PARENT, roll, radius, closestPass, isProtostar, isPrimordial }
