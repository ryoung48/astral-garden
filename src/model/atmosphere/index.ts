import type { Atmosphere, AtmosphereParams, CodeParams, Profile, ThinnedParams, YouthParams } from "@/model/atmosphere/types"
import { PLANET } from "@/model/planet"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"

const AIRS = ["vacuum", "trace", "breathable", "exotic", "corrosive", "insidious", "gas"] as const
const VACUUM = 0
const TRACE = 1
const BREATHABLE = 2
const EXOTIC = 3
const CORROSIVE = 4
const INSIDIOUS = 5
const GAS = 6

const THICKNESSES = ["none", "very thin", "thin", "standard", "dense", "very dense", "unusual", "helium", "hydrogen"] as const
const VERY_THIN = 1
const THIN = 2
const STANDARD = 3
const DENSE = 4
const VERY_DENSE = 5
const UNUSUAL = 6
const HELIUM = 7
const HYDROGEN = 8

const ODDITIES = ["none", "uneven", "layered", "high radiation", "steam", "storms", "tides", "seasonal"] as const
const LAYERED = 2
const STEAM = 4
const TIDES = 6

const HAZARDS = ["low oxygen", "high oxygen", "gas mix", "radioactive", "biologic", "particulates", "sulphur compounds", "occasionally corrosive"] as const
const LOW_OXYGEN = 1
const HIGH_OXYGEN = 2
const GAS_MIX = 4
const RADIOACTIVE = 8
const BIOLOGIC = 16
const PARTICULATES = 32
const SULPHUR = 64
const CORROSION = 128
const MOST_HAZARDS = 3

const CODES = { CLEAN: 6, EXOTIC: 10, CORROSIVE: 11, INSIDIOUS: 12, ENVELOPE: 13, GIANT: 14, UNUSUAL: 15, HELIUM: 16, HYDROGEN: 17 }
const AIR_CODES = Uint8Array.of(VACUUM, TRACE, BREATHABLE, CODES.EXOTIC, CODES.CORROSIVE, CODES.INSIDIOUS)
const FIRST_AIR_CODE = 2
const SMALLEST_WITH_AIR = 2
const AIR_THICKNESS = Uint8Array.of(VERY_THIN, VERY_THIN, THIN, THIN, STANDARD, STANDARD, DENSE, DENSE)
const AIR_TAINTED = Uint8Array.of(1, 0, 1, 0, 0, 1, 0, 1)
const EXOTIC_THICKNESS = Uint8Array.of(
	VERY_THIN,
	VERY_THIN,
	THIN,
	THIN,
	STANDARD,
	STANDARD,
	DENSE,
	DENSE,
	VERY_DENSE,
	VERY_DENSE,
	VERY_DENSE,
	VERY_DENSE,
	VERY_DENSE,
)
const EXOTIC_TAINTED = Uint8Array.of(1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1)
const CAUSTIC_ROLL = 12
const CORROSIVE_MAX_ROLL = Float64Array.of(3, 5, 7, 10, Number.POSITIVE_INFINITY)

const MIN_BAR = Float64Array.of(0, 0.1, 0.43, 0.7, 1.5, 2.5, 0.7, 100, 1000)
const LEAST_TRACE_BAR = 0.001
const MAX_BAR = Float64Array.of(0.0009, 0.42, 0.69, 1.49, 2.49, 10, 1.49, 1000, 5000)

const PRIMORDIAL_BAR = { min: 10, max: 3000 }

const SCORCHING = 473.15
const HOT = 443.65
const COLD = 204.65
const FRIGID = 196.15
const YOUNG_AGE = 0.1
const HEAVY = 1.2
const WET = 5
const TELLURIC = PLANET.type("telluric")
const PANTHALASSIC = PLANET.type("panthalassic")

const plain = { oddity: 0, tainted: false, caustic: false }

function _exotic({ rng, size, type, warmth }: AtmosphereParams): Profile {
	let roll = DICE.two(rng)
	if (size >= 2 && size <= 4) roll -= 2
	if (warmth >= HOT) roll -= 2
	if (warmth <= COLD) roll += 2
	if (type === TELLURIC) roll += 4
	const row = Math.max(2, Math.min(14, roll)) - 2
	return { air: EXOTIC, thickness: EXOTIC_THICKNESS[row]!, oddity: 0, tainted: EXOTIC_TAINTED[row] === 1, caustic: roll === CAUSTIC_ROLL }
}

function _harsh({ rng, code, size, type, warmth }: AtmosphereParams): Profile {
	const insidious = code === CODES.INSIDIOUS
	let roll = DICE.two(rng) + (insidious ? 2 : 0)
	if (size <= 4) roll -= 3
	if (size >= 8) roll += 2
	if (warmth >= HOT) roll += 4
	if (warmth <= COLD) roll -= 2
	if (type === TELLURIC) roll += 4
	return { ...plain, air: insidious ? INSIDIOUS : CORROSIVE, thickness: VERY_THIN + CORROSIVE_MAX_ROLL.findIndex((highest) => roll <= highest) }
}

function _oddity({ rng, type, gravity, liquid }: AtmosphereParams): number {
	const weights = Float64Array.of(0, 1, 1, 1, 1, 1, 1, 1)
	if (gravity <= HEAVY) weights[LAYERED] = 0
	if (liquid < WET) weights[TIDES] = 0
	if (liquid < WET || type === PANTHALASSIC) weights[STEAM] = 0
	return rng.weighted(weights)
}

function _envelope(params: AtmosphereParams): Profile {
	const { rng, type, warmth } = params
	const shallow = type === PANTHALASSIC ? 0 : 1
	const thickness = VERY_THIN + rng.weighted(Float64Array.of(shallow, 0, 0, 0, 1, 0.5, shallow / 2, shallow / 4))
	if (thickness >= HELIUM) return { ...plain, air: GAS, thickness }
	const hostile = warmth < FRIGID || warmth > SCORCHING
	const air = hostile || rng.random() < 1 / 6 ? EXOTIC : BREATHABLE
	return { ...plain, air, thickness, oddity: thickness === UNUSUAL ? _oddity(params) : 0 }
}

function _profile(params: AtmosphereParams): Profile {
	const { size, warmth } = params
	const hostile = warmth < FRIGID || warmth > SCORCHING
	const code = size <= 1 ? Math.min(params.code, TRACE) : params.code
	if (code <= TRACE) return { ...plain, air: code, thickness: 0 }
	if (code < CODES.EXOTIC && !hostile) {
		const row = code - FIRST_AIR_CODE
		return { ...plain, air: BREATHABLE, thickness: AIR_THICKNESS[row]!, tainted: AIR_TAINTED[row] === 1 }
	}
	if (code <= CODES.EXOTIC) return _exotic(params)
	if (code <= CODES.INSIDIOUS) return _harsh(params)
	if (code === CODES.ENVELOPE) return _envelope(params)
	if (code === CODES.UNUSUAL) return { ...plain, air: EXOTIC, thickness: UNUSUAL, oddity: _oddity(params) }
	return { ...plain, air: GAS, thickness: HYDROGEN }
}

function _hazards({ rng, age }: AtmosphereParams, { air, thickness }: Profile): number {
	const breathable = air === BREATHABLE
	const lifeless = air === GAS || age < YOUNG_AGE
	const mild = breathable && thickness >= THIN && thickness <= DENSE
	const shift = breathable && thickness === THIN ? -2 : breathable && thickness === DENSE ? 2 : 0
	let hazards = 0
	for (let count = 0; count < MOST_HAZARDS; count++) {
		const roll = DICE.two(rng) + shift
		const oxygen = mild && count === 0
		if (roll <= 2) hazards |= oxygen ? LOW_OXYGEN : GAS_MIX
		else if (roll >= 12) hazards |= oxygen ? HIGH_OXYGEN : GAS_MIX
		else if (roll === 3 || roll === 11) hazards |= RADIOACTIVE
		else if (roll === 4 || roll === 9) hazards |= lifeless ? GAS_MIX : BIOLOGIC
		else if (roll === 6 || roll === 10) hazards |= PARTICULATES
		else hazards |= roll === 8 ? SULPHUR : GAS_MIX
		if (roll !== 10) break
	}
	return hazards
}

function _pressure({ rng, type }: AtmosphereParams, { air, thickness, oddity }: Profile): number {
	if (air === TRACE) return rng.uniform({ min: LEAST_TRACE_BAR, max: 0.09 })
	if (oddity === STEAM) return rng.uniform({ min: 2.5, max: 5 })
	const min = type === PANTHALASSIC && (thickness === STANDARD || thickness === UNUSUAL) ? 1 : MIN_BAR[thickness]!
	return rng.uniform({ min, max: MAX_BAR[thickness]! })
}

function roll(params: AtmosphereParams): Atmosphere {
	const profile = _profile(params)
	const { air, thickness, oddity, tainted, caustic } = profile
	let hazards = caustic ? GAS_MIX | CORROSION : tainted ? _hazards(params, profile) : 0
	if (params.irradiated && air !== VACUUM && air !== TRACE) hazards |= RADIOACTIVE
	return { air, thickness, oddity, hazards, pressure: _pressure(params, profile) }
}

function thinned({ air, hazards, pressure }: ThinnedParams): Atmosphere {
	if (pressure < LEAST_TRACE_BAR) return { air: VACUUM, thickness: 0, oddity: 0, hazards: 0, pressure }
	if (pressure < MIN_BAR[VERY_THIN]!) return { air: TRACE, thickness: 0, oddity: 0, hazards: 0, pressure }
	return {
		air: air === BREATHABLE ? EXOTIC : air,
		thickness: MIN_BAR.subarray(0, UNUSUAL).findLastIndex((least) => least <= pressure),
		oddity: 0,
		hazards: hazards & ~(LOW_OXYGEN | HIGH_OXYGEN),
		pressure,
	}
}

function primordial(rng: Rng): Atmosphere {
	const pressure = Math.exp(rng.uniform({ min: Math.log(PRIMORDIAL_BAR.min), max: Math.log(PRIMORDIAL_BAR.max) }))
	return { air: GAS, thickness: HYDROGEN, oddity: 0, hazards: 0, pressure }
}

function youthCode({ rng, size, protostar }: YouthParams): number {
	if (size < SMALLEST_WITH_AIR) return VACUUM
	const rolled = DICE.two(rng) - 7 + size + (protostar ? 4 : 2)
	if (rolled >= 16) return CODES.HYDROGEN
	if (rolled >= 13) return CODES.UNUSUAL
	if (rolled >= (protostar ? 6 : 8)) return CODES.INSIDIOUS
	return rolled >= FIRST_AIR_CODE ? CODES.EXOTIC : Math.max(VACUUM, rolled)
}

function codeOf({ air, thickness, tainted }: CodeParams): number {
	if (air === GAS) return thickness === HELIUM ? CODES.HELIUM : CODES.HYDROGEN
	if (thickness === UNUSUAL) return CODES.UNUSUAL
	if (air !== BREATHABLE) return AIR_CODES[air]!
	if (thickness === VERY_DENSE) return CODES.ENVELOPE
	return FIRST_AIR_CODE + AIR_THICKNESS.findIndex((other, row) => other === thickness && AIR_TAINTED[row] === Number(tainted))
}

function hazardNames(hazards: number): string[] {
	return HAZARDS.filter((_, index) => hazards & (1 << index))
}

export const ATMOSPHERE = {
	AIRS,
	VACUUM,
	TRACE,
	BREATHABLE,
	EXOTIC,
	CORROSIVE,
	INSIDIOUS,
	GAS,
	THICKNESSES,
	VERY_THIN,
	VERY_DENSE,
	UNUSUAL,
	HELIUM,
	ODDITIES,
	STEAM,
	HAZARDS,
	LOW_OXYGEN,
	HIGH_OXYGEN,
	BIOLOGIC,
	GAS_MIX,
	SULPHUR,
	CODES,
	roll,
	thinned,
	primordial,
	youthCode,
	codeOf,
	hazardNames,
}
