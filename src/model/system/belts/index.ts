import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import type { BeltParams, BeltRef, Belts, RollParams, ShareParams } from "@/model/system/belts/types"
import { DICE } from "@/shared/dice"

const METAL_BASE = Uint8Array.of(60, 50, 40, 25, 15, 5, 0, 5, 5, 0, 0, 0, 0)
const METAL_DIE = Float64Array.of(5, 5, 5, 5, 5, 5, 5, 2, 1, 1, 1, 0.5, 0)
const STONE_BASE = Uint8Array.of(0, 5, 15, 30, 35, 40, 40, 35, 30, 15, 5, 5, 0)
const STONE_DIE = Float64Array.of(5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 2, 1)
const CARBON_BASE = Uint8Array.of(0, 0, 0, 0, 5, 5, 0, 10, 20, 40, 50, 60, 70)
const CARBON_DIE = Float64Array.of(0, 0.5, 1, 1, 1, 2, 5, 5, 5, 5, 5, 5, 5)
const LAST_ROW = METAL_BASE.length - 1
const MAX_HALF_WIDTH = 0.25
const SNOW_KELVIN = 170
const DEEP_FROST_KELVIN = 80
const LEAST_FROZEN = 0.6
const MOST_FROZEN = 0.95
const MIN_RICHNESS = 2
const MAX_RICHNESS = 12
const ROCKY_COUNTS = Float64Array.of(6, 6, 9.5, 9.5, 3.5, 3.5)
const ICY_COUNTS = Float64Array.of(0, 1, 5, 5, 5, 4)
const MOST_ASTEROIDS = ROCKY_COUNTS.length

function create(capacity: number): Belts {
	return {
		count: 0,
		body: new Uint16Array(capacity),
		inner: new Float64Array(capacity),
		outer: new Float64Array(capacity),
		metal: new Uint8Array(capacity),
		stone: new Uint8Array(capacity),
		carbon: new Uint8Array(capacity),
		ice: new Uint8Array(capacity),
		bulk: new Uint8Array(capacity),
		richness: new Uint8Array(capacity),
	}
}

function _share({ rng, base, die, row }: ShareParams): number {
	return base[row]! + Math.ceil(DICE.one(rng) * die[row]!)
}

function _compose({ rng, belts, regions, region, axis }: BeltParams): void {
	const belt = belts.count
	const beyond = ORBIT.numberOf(axis) - ORBIT.numberOf(ORBIT.habitableAxis(regions.luminosity[region]!))
	const modifier = beyond < -ORBIT.ROUNDING ? -4 : beyond > 2 + ORBIT.ROUNDING ? 4 : 0
	const row = Math.max(0, Math.min(LAST_ROW, DICE.two(rng) + modifier))
	const metal = _share({ rng, base: METAL_BASE, die: METAL_DIE, row })
	const stone = _share({ rng, base: STONE_BASE, die: STONE_DIE, row })
	const carbon = _share({ rng, base: CARBON_BASE, die: CARBON_DIE, row })
	const excess = Math.max(0, metal + stone + carbon - 100)
	belts.metal[belt] = Math.max(0, metal - excess)
	belts.stone[belt] = stone - Math.max(0, excess - metal)
	belts.carbon[belt] = carbon
}

function _freeze({ belts, regions, region, axis }: BeltParams): void {
	const belt = belts.count
	const kelvin = ORBIT.kelvin({ luminosity: regions.luminosity[region]!, axis })
	if (kelvin >= SNOW_KELVIN) return
	const depth = Math.min(1, (SNOW_KELVIN - kelvin) / (SNOW_KELVIN - DEEP_FROST_KELVIN))
	const frozen = LEAST_FROZEN + (MOST_FROZEN - LEAST_FROZEN) * depth
	const light = 100 - belts.metal[belt]! - belts.stone[belt]!
	const ice = Math.round(light * frozen)
	belts.ice[belt] = ice
	belts.carbon[belt] = Math.min(belts.carbon[belt]!, light - ice)
}

function _spread({ rng, belts, regions, region, axis, spread, besideGiant, outermost, vast }: BeltParams): void {
	const belt = belts.count
	const modifier = (besideGiant ? -1 : 0) + (outermost ? 3 : 0)
	const scale = vast ? 2 : 1
	const half = ((spread || DICE.two(rng) / 10) * (DICE.two(rng) + modifier) * scale) / 20
	const widest = MAX_HALF_WIDTH * scale
	const number = ORBIT.numberOf(axis)
	belts.inner[belt] = Math.max(regions.innermost[region]!, axis * (1 - widest), ORBIT.axisOf(number - half))
	belts.outer[belt] = Math.min(regions.outermost[region]!, axis * (1 + widest), ORBIT.axisOf(number + half))
}

function add(params: BeltParams): void {
	const { rng, belts, body, age } = params
	const belt = belts.count
	_compose(params)
	const metal = Math.floor(belts.metal[belt]! / 10)
	const bulk = Math.max(1, DICE.two(rng) - Math.floor(age / 2) + Math.floor(belts.carbon[belt]! / 10))
	_spread(params)
	belts.body[belt] = body
	belts.bulk[belt] = bulk
	belts.richness[belt] = Math.max(MIN_RICHNESS, Math.min(MAX_RICHNESS, DICE.two(rng) - 7 + bulk + metal - Math.ceil(belts.carbon[belt]! / 10)))
	_freeze(params)
	belts.count++
}

function isIcy({ belts, belt }: BeltRef): boolean {
	return belts.ice[belt]! > Math.max(belts.metal[belt]!, belts.stone[belt]!, belts.carbon[belt]!)
}

function rollAsteroids({ rng, ...ref }: RollParams): number {
	return 1 + rng.weighted(isIcy(ref) ? ICY_COUNTS : ROCKY_COUNTS)
}

function rollMaterial({ rng, belts: { metal, stone, carbon, ice }, belt }: RollParams): number {
	let left = rng.random() * (metal[belt]! + stone[belt]! + carbon[belt]! + ice[belt]!)
	left -= metal[belt]!
	if (left < 0) return PLANET.METAL
	left -= stone[belt]!
	if (left < 0) return PLANET.ROCK
	return left < carbon[belt]! ? PLANET.CARBON : PLANET.ICE
}

export const BELTS = { SNOW_KELVIN, MOST_ASTEROIDS, create, add, isIcy, rollAsteroids, rollMaterial }
