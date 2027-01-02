import { ATMOSPHERE } from "@/model/atmosphere"
import type { AirParams, ColdParams, Makeup, MakeupParams } from "@/model/climate/makeup/types"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { SPECTRUM } from "@/model/star/spectrum"
import { DICE } from "@/shared/dice"

const CHEMISTRIES = ["none", "water", "ammonia", "methane", "sulfur", "chlorine"] as const
const NONE = 0
const WATER = 1
const AMMONIA = 2
const METHANE = 3
const SULFUR = 4
const CHLORINE = 5

const ROCK = 0
const ICE = 1
const GAS = 2

const FULL = 10
const DEEP = 11
const MOLTEN = 12
const CORE = 13

const { CODES } = ATMOSPHERE
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

function _cold({ rng, zone, shift, wettest }: ColdParams): number {
	const roll = DICE.one(rng) + (zone === ORBIT.OUTER ? 2 : 0) + shift
	if (roll <= wettest) return WATER
	return roll <= wettest + 2 ? AMMONIA : METHANE
}

function _rich(params: MakeupParams["rng"]): number {
	const roll = DICE.two(params)
	if (roll <= 8) return WATER
	return roll <= 11 ? SULFUR : CHLORINE
}

function _foul(rng: MakeupParams["rng"]): number {
	return rng.random() < 0.8 ? CODES.EXOTIC : CODES.CORROSIVE
}

function _air({ rng, size, chemistry }: AirParams): number {
	return chemistry === WATER ? clamp(DICE.two(rng) - 7 + size, 2, 9) : _foul(rng)
}

function roll({ rng, type, size, zone, spectral, home = false, chlorinated = false }: MakeupParams): Makeup {
	if (home) return { code: CODES.CLEAN, liquid: rng.randint({ min: 5, max: 9 }), chemistry: WATER, crust: ROCK }
	const rock = { chemistry: NONE, crust: ROCK }
	const shift = spectral === SPECTRUM.K ? 2 : spectral === SPECTRUM.M ? 4 : 0
	switch (PLANET.TYPES[type]!) {
		case "acheronian":
		case "asphodelian":
			return { ...rock, code: 1, liquid: 0 }
		case "asteroid belt":
		case "asteroid":
		case "stygian":
			return { ...rock, code: 0, liquid: 0 }
		case "chthonian":
			return { code: 1, liquid: 0, chemistry: NONE, crust: GAS }
		case "jovian":
			return { code: CODES.GIANT, liquid: CORE, chemistry: NONE, crust: GAS }
		case "meltball":
		case "proto-dwarf":
		case "proto-terrestrial":
		case "proto-helian":
			return { ...rock, code: 1, liquid: MOLTEN }
		case "telluric":
			return { ...rock, code: rng.randint({ min: 1, max: 3 }) === 1 ? CODES.CORROSIVE : CODES.INSIDIOUS, liquid: 0 }
		case "jani-lithic":
			return { ...rock, code: DICE.one(rng) <= 3 ? 0 : _foul(rng), liquid: 0 }
		case "helian":
			return { ...rock, code: CODES.ENVELOPE, liquid: DICE.one(rng) <= 2 ? 0 : DICE.two(rng) - 2 }
		case "hebean":
			return {
				...rock,
				code: DICE.one(rng) + size - 6 >= 2 ? CODES.EXOTIC : 1,
				liquid: clamp(DICE.two(rng) + size - 11, 0, DEEP),
			}
		case "rockball":
			return { ...rock, code: 0, liquid: clamp(DICE.two(rng) + size - 11 + 2 * (zone - ORBIT.INNER), 0, FULL) }
		case "snowball": {
			const chemistry = _cold({ rng, zone, shift: 0, wettest: 4 })
			return { code: DICE.one(rng) <= 4 ? 0 : 1, liquid: DICE.one(rng) <= 2 ? FULL : Math.max(1, DICE.two(rng) - 2), chemistry, crust: ICE }
		}
		case "geo-cyclic": {
			const chemistry = _cold({ rng, zone, shift: 0, wettest: 4 })
			const code = DICE.one(rng) > 3 ? _foul(rng) : 1
			return { code, liquid: clamp(DICE.two(rng) + size - 7 - (code === 1 ? 4 : 0), 0, FULL), chemistry, crust: ROCK }
		}
		case "geo-tidal": {
			const chemistry = _cold({ rng, zone, shift: zone === ORBIT.EPISTELLAR ? -2 : 0, wettest: 4 })
			return {
				code: _air({ rng, size, chemistry }),
				liquid: DICE.roll({ rng, count: 2, sides: 3 }) - 2,
				chemistry,
				crust: chemistry === METHANE ? ICE : ROCK,
			}
		}
		case "arid": {
			const chemistry = _cold({ rng, zone, shift, wettest: 6 })
			return { code: _air({ rng, size, chemistry }), liquid: rng.randint({ min: 1, max: 3 }), chemistry, crust: ROCK }
		}
		case "vesperian": {
			const chemistry = chlorinated ? CHLORINE : WATER
			return { code: _air({ rng, size, chemistry }), liquid: Math.max(1, DICE.two(rng) - 2), chemistry, crust: ROCK }
		}
		case "oceanic": {
			const chemistry = _cold({ rng, zone, shift, wettest: 6 })
			const die = DICE.one(rng)
			const code = chemistry === WATER ? clamp(DICE.two(rng) + size - 6 - shift / 2, 2, 12) : die === 1 ? 1 : die <= 4 ? CODES.EXOTIC : CODES.INSIDIOUS
			return { code, liquid: rng.random() < 5 / 6 ? FULL : DEEP, chemistry, crust: ROCK }
		}
		case "panthalassic": {
			const chemistry = DICE.one(rng) + shift <= 6 ? _rich(rng) : METHANE
			return { code: Math.min(DICE.one(rng) + 8, CODES.ENVELOPE), liquid: DEEP, chemistry, crust: ROCK }
		}
		case "tectonic": {
			const cold = _cold({ rng, zone, shift, wettest: 6 })
			const chemistry = cold === WATER ? _rich(rng) : cold
			return { code: _air({ rng, size, chemistry }), liquid: rng.randint({ min: 4, max: 9 }), chemistry, crust: ROCK }
		}
	}
}

export const MAKEUP = { CHEMISTRIES, WATER, AMMONIA, METHANE, SULFUR, CHLORINE, ICE, GAS, FULL, DEEP, MOLTEN, CORE, roll }
