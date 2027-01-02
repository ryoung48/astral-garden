import { ORBIT } from "@/model/orbit"
import { CATALOG } from "@/model/planet/catalog"
import type {
	AsteroidParams,
	CarbonParams,
	DensityParams,
	DiameterParams,
	Ground,
	KindParams,
	MassParams,
	Mix,
	PickParams,
	Planet,
	PlanetBulk,
	PlanetParams,
	PlanetType,
	SizeParams,
	TypeParams,
	WithinParams,
} from "@/model/planet/types"
import { SPECTRUM } from "@/model/star/spectrum"
import { DICE } from "@/shared/dice"
import { RANDOM } from "@/shared/random"

// A world's look is seeded by the exact bits of its diameter and mass, so both are worked out in single precision, step by step.
const { fround } = Math
const SINGLES = new Float32Array(2)
const SINGLE_BITS = new Uint32Array(SINGLES.buffer)
const KINDS = ["asteroid belt", "dwarf", "terrestrial", "helian", "jovian"] as const
const BELT = 0
const DWARF = 1
const TERRESTRIAL = 2
const HELIAN = 3
const JOVIAN = 4

const type = (id: PlanetType) => CATALOG.TYPES.indexOf(id)
const ANY_TYPE = -1
const MELTBALL = type("meltball")
const ASTEROID = type("asteroid")
const FREEZING = Uint8Array.of(type("arid"), type("oceanic"), type("tectonic"))
const CHTHONIAN = type("chthonian")

const mix = (...rows: [PlanetType, number][]): Mix => ({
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
const NO_SIZE = -1
const SMALL_JOVIAN = 16
const LARGE_JOVIAN = 18
const LARGEST_SEED_KM = MAX_KM[1]!
const SMALL_JOVIAN_SKEW = 2.4

const MATERIALS = ["exotic ice", "mostly ice", "mostly rock", "rock and metal", "mostly metal", "compressed metal", "hydrogen and helium", "carbon"] as const
const MOSTLY_ICE = 1
const MOSTLY_ROCK = 2
const ROCK_AND_METAL = 3
const EMPTY_BELT: Planet = { type: BELT, diameter: 0, mass: 0, material: MOSTLY_ROCK }
const MOSTLY_METAL = 4
const ENVELOPE = 6
const CARBON = 7
const CARBON_CHANCE = 0.01
const MATERIAL_MAX_ROLL = Float64Array.of(-4, 2, 6, 11, 14, Number.POSITIVE_INFINITY)
const DENSITY_BASE = Float32Array.of(0.03, 0.18, 0.5, 0.82, 1.15, 1.5)
const DENSITY_STEP = Float32Array.of(0.03, 0.029, 0.03, 0.03, 0.03, 0.05)
const ENVELOPE_LEAST = fround(0.08)
const ENVELOPE_RANGE = fround(fround(0.35) - ENVELOPE_LEAST)
const OLD_AGE = 10

function rollRockyKind({ rng, zone }: KindParams): number {
	return DWARF + rng.weighted(ROCKY_ODDS[zone]!)
}

function rollSize({ rng, kind }: SizeParams): number {
	return kind === JOVIAN ? SMALL_JOVIAN + rng.weighted(JOVIAN_ODDS) : rng.randint({ min: SMALLEST[kind]!, max: LARGEST[kind]! })
}

function freezes(id: number): boolean {
	return FREEZING.includes(id)
}

function pick({ rng, mix: { types, weights } }: PickParams): number {
	return types[rng.weighted(weights)]!
}

function rollType({ rng, zone, kind, scorched }: TypeParams): number {
	return scorched ? SCORCHED[kind]! : pick({ rng, mix: MIXES[kind]![zone]! })
}

function kindOf(size: number): number {
	return LARGEST.findIndex((largest) => size <= largest)
}

function _between({ size, share }: { size: number; share: number }): number {
	return fround(fround(fround(share) * (MAX_KM[size]! - MIN_KM[size]!)) + MIN_KM[size]!)
}

function rollDiameter({ rng, size }: DiameterParams): number {
	return _between({ size, share: rng.random() })
}

function sizeWithin({ size, diameter }: WithinParams): number {
	let largest = size
	while (largest > 0 && MIN_KM[largest]! > diameter) largest--
	return largest
}

function _diameter({ rng, size }: DiameterParams): number {
	const share = rng.random() ** (size === SMALL_JOVIAN ? SMALL_JOVIAN_SKEW : 1)
	return _between({ size, share })
}

function _volume(diameter: number): number {
	const earths = fround(diameter / EARTH_KM)
	return fround(fround(earths * earths) * earths)
}

function massOf({ density, diameter }: MassParams): number {
	return fround(density * _volume(diameter))
}

function densityOf({ mass, diameter }: PlanetBulk): number {
	return mass / _volume(diameter)
}

function gravity({ mass, diameter }: PlanetBulk): number {
	return mass / (diameter / EARTH_KM) ** 2
}

function _mirrored(bits: number): number {
	const pairs = ((bits >>> 1) & 0x55555555) | ((bits & 0x55555555) << 1)
	const nibbles = ((pairs >>> 2) & 0x33333333) | ((pairs & 0x33333333) << 2)
	const bytes = ((nibbles >>> 4) & 0x0f0f0f0f) | ((nibbles & 0x0f0f0f0f) << 4)
	return (bytes >>> 24) | ((bytes >>> 8) & 0xff00) | ((bytes << 8) & 0xff0000) | (bytes << 24)
}

function seedOf({ mass, diameter }: PlanetBulk): number {
	SINGLES[0] = diameter
	SINGLES[1] = mass
	return (SINGLE_BITS[0]! ^ _mirrored(SINGLE_BITS[1]!)) >>> 0
}

function _density({ rng, material }: AsteroidParams): number {
	return fround(DENSITY_BASE[material]! + fround(DENSITY_STEP[material]! * (DICE.two(rng) - 2)))
}

function _rockyGround({ rng, size, axis, luminosity, age }: DensityParams): Ground {
	const adrift = luminosity === 0
	const beyond = adrift ? DICE.one(rng) - 2 : ORBIT.numberOf(axis) - ORBIT.numberOf(ORBIT.habitableAxis(luminosity))
	let roll = DICE.two(rng) + (beyond <= ORBIT.ROUNDING ? 1 : -1 - Math.floor(beyond + ORBIT.ROUNDING))
	if (size <= 4) roll -= 1
	else if (size >= 10) roll += 3
	else if (size >= 6) roll += 1
	if (age > OLD_AGE) roll -= 1
	const material = MATERIAL_MAX_ROLL.findIndex((highest) => roll <= highest)
	return { material, density: _density({ rng, material }) }
}

function asteroid({ rng, material }: AsteroidParams): Planet {
	const diameter = rollDiameter({ rng, size: 0 })
	const ground = material === CARBON ? MOSTLY_ROCK : material
	return { type: ASTEROID, diameter, mass: massOf({ density: _density({ rng, material: ground }), diameter }), material }
}

function rollGround(params: DensityParams): Ground {
	if (params.size < SMALL_JOVIAN) return _rockyGround(params)
	return { material: ENVELOPE, density: fround(fround(fround(params.rng.random()) * ENVELOPE_RANGE) + ENVELOPE_LEAST) }
}

function settleMaterial({ material, spectral, ...bulk }: CarbonParams): number {
	const eligible = (material === MOSTLY_ROCK || material === ROCK_AND_METAL) && spectral >= SPECTRUM.F
	return eligible && RANDOM.create(RANDOM.seedToNumber(`carbon:${seedOf(bulk)}`)).random() < CARBON_CHANCE ? CARBON : material
}

function roll(params: PlanetParams): Planet {
	const { rng, kind, size, axis, luminosity } = params
	if (kind === BELT) return EMPTY_BELT
	const rolled = params.type === ANY_TYPE ? rollType({ ...params, zone: ORBIT.zone({ luminosity, axis }) }) : params.type
	const diameter = _diameter({ rng, size })
	const { material, density } = rollGround(params)
	return { type: rolled, diameter, mass: massOf({ density, diameter }), material }
}

export const PLANET = {
	KINDS,
	BELT,
	DWARF,
	TERRESTRIAL,
	HELIAN,
	JOVIAN,
	NO_SIZE,
	EMPTY_BELT,
	LARGEST_SEED_KM,
	SMALL_JOVIAN,
	LARGE_JOVIAN,
	TYPES: CATALOG.TYPES,
	ANY_TYPE,
	MELTBALL,
	EARTH_KM,
	MATERIALS,
	ICE: MOSTLY_ICE,
	ROCK: MOSTLY_ROCK,
	ROCK_AND_METAL,
	METAL: MOSTLY_METAL,
	ENVELOPE,
	CARBON,
	type,
	mix,
	freezes,
	pick,
	kindOf,
	sizeWithin,
	rollRockyKind,
	rollSize,
	rollType,
	rollDiameter,
	rollGround,
	settleMaterial,
	massOf,
	densityOf,
	gravity,
	seedOf,
	asteroid,
	roll,
}
