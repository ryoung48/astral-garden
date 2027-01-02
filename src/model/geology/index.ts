import type {
	CrustedParams,
	GiantParams,
	HeatParams,
	KneadedParams,
	MatureParams,
	MeltParams,
	MoltenParams,
	SettleParams,
	SurgedParams,
} from "@/model/geology/types"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { YOUTH } from "@/model/youth"
import type { Rng } from "@/shared/random/types"

const ROCKBALL = PLANET.type("rockball")
const SNOWBALL = PLANET.type("snowball")
const HEBEAN = PLANET.type("hebean")
const GEO_TIDAL = PLANET.type("geo-tidal")
const GEO_CYCLIC = PLANET.type("geo-cyclic")
const MOLTEN = Int8Array.of(-1, PLANET.type("proto-dwarf"), PLANET.type("proto-terrestrial"), PLANET.type("proto-helian"))
const MELTING_HEAT = 1000
const KNEADING_HEAT = 5
const ACTIVE_HEAT = 20
const DEAD_HEAT = 1
const JUPITER = { kelvin: 100, mass: 318, age: 4.5 }
const MILLION_YEARS = 1000
const SMALLEST_MOLTEN = 2
const FASTEST_CRUST = 2
// Many worlds sit at exactly 1 or 0.5, so the limits leave room for rounding.
const HEAVY_DENSITY = 1.00001
const LIGHT_DENSITY = 0.49999
const ACTIVE_STRESS = 10

function heat({ size, age, density, moonSizes, isMoon }: HeatParams): number {
	const stress = size - age + (isMoon ? 1 : 0) + (density > HEAVY_DENSITY ? 2 : density < LIGHT_DENSITY ? -1 : 0) + moonSizes
	return stress < 1 ? 0 : Math.floor(stress) ** 2
}

function giantKelvin({ mass, age }: GiantParams): number {
	return JUPITER.kelvin * (mass / JUPITER.mass) ** 0.4 * (age / JUPITER.age) ** -0.32
}

function melts({ kind, stress }: MeltParams): boolean {
	return kind === PLANET.DWARF && stress > MELTING_HEAT
}

function _kneaded(rng: Rng): number {
	return rng.random() < 1 / 3 ? GEO_TIDAL : HEBEAN
}

function isKneaded({ stress, residual }: KneadedParams): boolean {
	return stress > ACTIVE_STRESS && stress - residual > KNEADING_HEAT
}

function surged({ rng, type, kind, ...strain }: SurgedParams): number {
	if (melts({ kind, stress: strain.stress })) return PLANET.MELTBALL
	return kind === PLANET.DWARF && (type === ROCKBALL || type === GEO_CYCLIC) && isKneaded(strain) ? _kneaded(rng) : type
}

function _settle({ rng, type, kind, zone, tidal, heat: internal }: SettleParams): number {
	const total = internal + tidal
	if (melts({ kind, stress: total })) return PLANET.MELTBALL
	const quiet = type === ROCKBALL || type === GEO_CYCLIC
	const restless = type === HEBEAN || type === GEO_TIDAL
	if (quiet && tidal > KNEADING_HEAT) return _kneaded(rng)
	if (type === ROCKBALL && total > ACTIVE_HEAT) return GEO_CYCLIC
	if ((restless || type === GEO_CYCLIC) && total < DEAD_HEAT) return zone === ORBIT.OUTER && rng.random() >= 0.5 ? SNOWBALL : ROCKBALL
	return restless && tidal < DEAD_HEAT ? GEO_CYCLIC : type
}

function crusted({ size, age }: CrustedParams): number {
	return size < SMALLEST_MOLTEN ? Number.POSITIVE_INFINITY : (age * MILLION_YEARS) / ((size - SMALLEST_MOLTEN) ** 2 + FASTEST_CRUST)
}

function _molten({ type, kind, size, age }: MoltenParams): number {
	return crusted({ size, age }) >= 1 || type === PLANET.MELTBALL || kind === PLANET.JOVIAN ? type : MOLTEN[kind]!
}

function mature({ sun, size, ...params }: MatureParams): number {
	const type = _settle(params)
	return YOUTH.isYoung(sun) ? _molten({ type, kind: params.kind, size, age: sun.age }) : type
}

export const GEOLOGY = { heat, giantKelvin, melts, isKneaded, surged, crusted, mature }
