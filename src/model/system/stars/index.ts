import { ORBIT } from "@/model/orbit"
import { STAR } from "@/model/star"
import { SPECTRUM } from "@/model/star/spectrum"
import type { StarRef, Stars } from "@/model/star/types"
import { HIERARCHY } from "@/model/system/hierarchy"
import type { AddParams, CompanionsParams } from "@/model/system/stars/types"
import type { SystemRef } from "@/model/system/types"
import { DICE } from "@/shared/dice"
import { RANDOM } from "@/shared/random"

const MAX_STARS = 8
const COMPANION_TARGET = 11
const ECCENTRIC_COMPANION = 2
const OLD_AGE = 1
const ADRIFT_CHANCE = 0.01

function _empty(): Stars {
	return {
		count: 0,
		parent: new Int8Array(MAX_STARS),
		role: new Uint8Array(MAX_STARS),
		spectral: new Uint8Array(MAX_STARS),
		luminosityClass: new Uint8Array(MAX_STARS),
		subtype: new Uint8Array(MAX_STARS),
		mass: new Float64Array(MAX_STARS),
		diameter: new Float64Array(MAX_STARS),
		temperature: new Float64Array(MAX_STARS),
		luminosity: new Float64Array(MAX_STARS),
		age: new Float64Array(MAX_STARS),
		cleared: new Float64Array(MAX_STARS),
		axis: new Float64Array(MAX_STARS),
		eccentricity: new Float64Array(MAX_STARS),
		inclination: new Float64Array(MAX_STARS),
		years: new Float64Array(MAX_STARS),
	}
}

function _orbitNumber({ rng, stars, parent, role }: AddParams): number {
	const die = DICE.one(rng)
	if (role === STAR.INNER) return Math.max(0.5, die - 1)
	if (role === STAR.OUTER) return die + 5
	if (role === STAR.DISTANT) return die + 11
	if (SPECTRUM.isGiant(stars.luminosityClass[parent]!)) return die * ORBIT.numberOf(stars.cleared[parent]!)
	return die / 10 + (DICE.two(rng) - 7) / 100
}

function _add(params: AddParams): number {
	const { rng, stars, parent, role, sunlike = false } = params
	const star = stars.count++
	stars.parent[star] = parent
	stars.role[star] = role
	STAR.roll({ rng, stars, star, sunlike })
	if (parent === STAR.NO_PARENT) return star
	const number = _orbitNumber(params)
	const nested = stars.parent[parent] === STAR.NO_PARENT ? 0 : 1
	const settled = number < 1 && stars.age[star]! > OLD_AGE ? 1 : 0
	const eccentricity = ORBIT.eccentricity({ rng, modifier: ECCENTRIC_COMPANION + nested - settled })
	const closest = Math.max(stars.cleared[parent]!, STAR.closestPass({ stars, a: star, b: parent }))
	stars.eccentricity[star] = eccentricity
	stars.inclination[star] = ORBIT.inclination(rng)
	stars.axis[star] = Math.max(ORBIT.axisOf(number), closest / (1 - eccentricity))
	return star
}

function _companionTarget({ stars, star }: StarRef): number {
	const spectral = stars.spectral[star]!
	const luminosityClass = stars.luminosityClass[star]!
	if (spectral > SPECTRUM.M) return COMPANION_TARGET + 1
	if (luminosityClass < SPECTRUM.V || spectral <= SPECTRUM.F) return COMPANION_TARGET - 1
	return spectral === SPECTRUM.M ? COMPANION_TARGET + 1 : COMPANION_TARGET
}

function _addCompanions({ rng, stars, star, target }: CompanionsParams): void {
	const spectral = stars.spectral[star]!
	if (spectral === SPECTRUM.Y || spectral === SPECTRUM.NEUTRON_STAR || spectral === SPECTRUM.BLACK_HOLE) return
	if (DICE.two(rng) >= target) _add({ rng, stars, parent: star, role: STAR.EPISTELLAR })
	if (stars.parent[star] !== STAR.NO_PARENT) return
	for (const role of [STAR.INNER, STAR.OUTER, STAR.DISTANT]) {
		if (DICE.two(rng) >= target) _addCompanions({ rng, stars, star: _add({ rng, stars, parent: star, role }), target })
	}
}

function _alignAges(stars: Stars): void {
	if (SPECTRUM.isRemnant(stars.spectral[0]!)) return
	const oldest = stars.age.reduce((age, next) => Math.max(age, next))
	for (let star = 0; star < stars.count; star++) if (!SPECTRUM.isRemnant(stars.spectral[star]!)) stars.age[star] = oldest
}

function seedOf({ seed, system }: SystemRef): number {
	return RANDOM.seedToNumber(`galaxy:${RANDOM.seedToNumber(seed)}:${system}`)
}

function _isAdrift(ref: SystemRef): boolean {
	return ref.capital !== true && RANDOM.create(RANDOM.seedToNumber(`adrift:${seedOf(ref)}`)).random() < ADRIFT_CHANCE
}

function roll(ref: SystemRef): Stars {
	if (_isAdrift(ref)) return _empty()
	const sunlike = ref.capital === true
	const rng = RANDOM.create(seedOf(ref))
	const stars = _empty()
	const star = _add({ rng, stars, parent: STAR.NO_PARENT, role: STAR.PRIMARY, sunlike })
	if (!sunlike) _addCompanions({ rng, stars, star, target: _companionTarget({ stars, star }) })
	HIERARCHY.settle(stars)
	_alignAges(stars)
	return stars
}

export const SYSTEM_STARS = { MAX_STARS, seedOf, roll }
