import { ORBIT } from "@/model/orbit"
import type { DensityParams, KindParams, Mix, Planet, PlanetParams, SizeParams, TypeParams } from "@/model/planet/types"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"

const KINDS = ["asteroid belt", "dwarf", "terrestrial", "helian", "jovian"] as const
const BELT = 0
const DWARF = 1
const TERRESTRIAL = 2
const HELIAN = 3
const JOVIAN = 4

const TYPES = [
	"asteroid belt",
	"rockball",
	"snowball",
	"meltball",
	"hebean",
	"geo-tidal",
	"stygian",
	"arid",
	"oceanic",
	"tectonic",
	"telluric",
	"acheronian",
	"helian",
	"panthalassic",
	"asphodelian",
	"jovian",
	"chthonian",
] as const
const type = (id: (typeof TYPES)[number]) => TYPES.indexOf(id)
const ANY_TYPE = -1
const MELTBALL = type("meltball")
const CHTHONIAN = type("chthonian")

const mix = (...rows: [(typeof TYPES)[number], number][]): Mix => ({
	types: Uint8Array.from(rows, ([id]) => type(id)),
	weights: Float64Array.from(rows, ([, weight]) => weight),
})
const MIXES = [
	[mix(["asteroid belt", 1]), mix(["asteroid belt", 1]), mix(["asteroid belt", 1])],
	[mix(["rockball", 15], ["hebean", 2], ["geo-tidal", 1]), mix(["rockball", 1]), mix(["snowball", 5], ["rockball", 1])],
	[mix(["arid", 5], ["telluric", 1]), mix(["telluric", 9], ["arid", 9], ["oceanic", 11], ["tectonic", 7]), mix(["arid", 2], ["tectonic", 1])],
	[mix(["helian", 5], ["asphodelian", 1]), mix(["helian", 2], ["panthalassic", 1]), mix(["helian", 1])],
	[mix(["jovian", 5], ["chthonian", 1]), mix(["jovian", 1]), mix(["jovian", 1])],
]
const SCORCHED = Uint8Array.of(BELT, type("stygian"), type("acheronian"), type("asphodelian"), CHTHONIAN)

const ROCKY_ODDS = [Float64Array.of(2, 2, 1), Float64Array.of(2, 3, 1), Float64Array.of(2, 2, 1)]
const SMALLEST = Int8Array.of(-1, 0, 5, 11, 16)
const LARGEST = Int8Array.of(-1, 4, 10, 15, 18)
const JOVIAN_ODDS = Float64Array.of(3, 2, 1)
const EARTH_KM = 12_742
const MIN_KM = Float64Array.of(
	400,
	1000,
	2800,
	4000,
	5600,
	7200,
	8800,
	10400,
	12000,
	13600,
	15200,
	16800,
	18400,
	20000,
	21600,
	23200,
	2 * EARTH_KM,
	6 * EARTH_KM,
	8 * EARTH_KM,
)
const MAX_KM = Float64Array.of(
	800,
	2000,
	3600,
	5600,
	7200,
	8800,
	10400,
	12000,
	13600,
	15200,
	16800,
	18400,
	20000,
	21600,
	23200,
	24800,
	6 * EARTH_KM,
	12 * EARTH_KM,
	18 * EARTH_KM,
)
const SMALL_JOVIAN = 16
const SMALL_JOVIAN_SKEW = 2.4

const MATERIAL_MAX_ROLL = Float64Array.of(-4, 2, 6, 11, 14, Number.POSITIVE_INFINITY)
const DENSITY_BASE = Float64Array.of(0.03, 0.18, 0.5, 0.82, 1.15, 1.5)
const DENSITY_STEP = Float64Array.of(0.03, 0.029, 0.03, 0.03, 0.03, 0.05)
const OLD_AGE = 10

function rollRockyKind({ rng, zone }: KindParams): number {
	return DWARF + rng.weighted(ROCKY_ODDS[zone]!)
}

function rollSize({ rng, kind }: SizeParams): number {
	return kind === JOVIAN ? SMALL_JOVIAN + rng.weighted(JOVIAN_ODDS) : rng.randint({ min: SMALLEST[kind]!, max: LARGEST[kind]! })
}

function _rollType({ rng, zone, kind, scorched }: TypeParams): number {
	if (scorched) return SCORCHED[kind]!
	const { types, weights } = MIXES[kind]![zone]!
	return types[rng.weighted(weights)]!
}

function _diameter({ rng, size }: { rng: Rng; size: number }): number {
	const share = rng.random() ** (size === SMALL_JOVIAN ? SMALL_JOVIAN_SKEW : 1)
	return MIN_KM[size]! + (MAX_KM[size]! - MIN_KM[size]!) * share
}

function _rockyDensity({ rng, size, axis, luminosity, age }: DensityParams): number {
	const beyond = ORBIT.numberOf(axis) - ORBIT.numberOf(ORBIT.habitableAxis(luminosity))
	let roll = DICE.two(rng) + (beyond <= 0 ? 1 : -1 - Math.floor(beyond))
	if (size <= 4) roll -= 1
	else if (size >= 10) roll += 3
	else if (size >= 6) roll += 1
	if (age > OLD_AGE) roll -= 1
	const material = MATERIAL_MAX_ROLL.findIndex((highest) => roll <= highest)
	return DENSITY_BASE[material]! + DENSITY_STEP[material]! * (DICE.two(rng) - 2)
}

function roll(params: PlanetParams): Planet {
	const { rng, kind, size, axis, luminosity } = params
	if (kind === BELT) return { type: BELT, diameter: 0, mass: 0 }
	const rolled = params.type === ANY_TYPE ? _rollType({ ...params, zone: ORBIT.zone({ luminosity, axis }) }) : params.type
	const diameter = _diameter({ rng, size })
	const density = kind === JOVIAN ? rng.uniform({ min: 0.08, max: 0.35 }) : _rockyDensity(params)
	return { type: rolled, diameter, mass: density * (diameter / EARTH_KM) ** 3 }
}

export const PLANET = { KINDS, BELT, DWARF, TERRESTRIAL, HELIAN, JOVIAN, TYPES, ANY_TYPE, MELTBALL, rollRockyKind, rollSize, roll }
