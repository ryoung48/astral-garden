import { CATALOG } from "@/model/planet/catalog"
import type { PlanetBulk, PlanetType } from "@/model/planet/types"

const KINDS = ["asteroid belt", "dwarf", "terrestrial", "helian", "jovian"] as const
const BELT = 0
const DWARF = 1
const TERRESTRIAL = 2
const JOVIAN = 4

const type = (id: PlanetType) => CATALOG.TYPES.indexOf(id)
const FREEZING = Uint8Array.of(type("arid"), type("oceanic"), type("tectonic"))

const EARTH_KM = 12_742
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
const LARGEST_SEED_KM = MAX_KM[1]!

const MATERIALS = ["exotic ice", "mostly ice", "mostly rock", "rock and metal", "mostly metal", "compressed metal", "hydrogen and helium", "carbon"] as const
const MOSTLY_ICE = 1
const MOSTLY_ROCK = 2
const ROCK_AND_METAL = 3
const MOSTLY_METAL = 4
const ENVELOPE = 6
const CARBON = 7

function freezes(id: number): boolean {
	return FREEZING.includes(id)
}

function _volume(diameter: number): number {
	const earths = diameter / EARTH_KM
	return earths * earths * earths
}

function densityOf({ mass, diameter }: PlanetBulk): number {
	return mass / _volume(diameter)
}

function gravity({ mass, diameter }: PlanetBulk): number {
	return mass / (diameter / EARTH_KM) ** 2
}

function seedOf({ mass, diameter }: PlanetBulk): number {
	const [wide, heavy] = new Uint32Array(Float32Array.of(diameter, mass).buffer)
	let flipped = 0
	for (let bit = 0; bit < 32; bit++) flipped |= ((heavy! >>> bit) & 1) << (31 - bit)
	return (wide! ^ flipped) >>> 0
}

export const PLANET = {
	KINDS,
	BELT,
	DWARF,
	TERRESTRIAL,
	JOVIAN,
	LARGEST_SEED_KM,
	TYPES: CATALOG.TYPES,
	EARTH_KM,
	MATERIALS,
	ICE: MOSTLY_ICE,
	ROCK: MOSTLY_ROCK,
	ROCK_AND_METAL,
	METAL: MOSTLY_METAL,
	ENVELOPE,
	CARBON,
	type,
	freezes,
	densityOf,
	gravity,
	seedOf,
}
