import { expect, test } from "vitest"
import { MAKEUP } from "@/model/climate/makeup"
import { PASTA } from "@/model/pasta"
import { WEATHER } from "@/model/weather"
import type { Zone } from "@/model/weather/types"
import { RANDOM } from "@/shared/random"
import { CLIMATE_TOKENS } from "@/ui/components/climate-tokens"

const earth = {
	kelvin: 288,
	sunlight: 1,
	eccentricity: 0.017,
	years: 1,
	tilt: 23.4,
	day: 24,
	facesStar: false,
	pressure: 1,
	water: 0.7,
	chemistry: MAKEUP.WATER,
}
const survey = (changes: Partial<typeof earth> = {}) => WEATHER.survey({ ...earth, ...changes, rng: RANDOM.create(1) })
const shareOf = ({ names, zones, found }: { names: readonly string[]; zones: Zone[]; found: RegExp }) =>
	zones.filter(({ zone }) => found.test(names[zone]!)).reduce((sum, { share }) => sum + share, 0)

test("an Earth twin has tropical, temperate, dry and frozen climates in believable shares", () => {
	const { land, sea } = survey()
	expect(land.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1)
	expect(sea.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1)
	const onLand = (found: RegExp) => shareOf({ names: PASTA.LAND, zones: land, found })
	expect(onLand(/tropical/)).toBeGreaterThan(0.25)
	expect(onLand(/temperate|boreal|subtropical/)).toBeGreaterThan(0.1)
	expect(onLand(/desert/)).toBeGreaterThan(0.05)
	expect(onLand(/tundra|ice/)).toBeGreaterThan(0.05)
	expect(onLand(/swelter|parch|pulse/)).toBe(0)
	expect(shareOf({ names: PASTA.SEA, zones: sea, found: /ice/ })).toBeLessThan(0.3)
})

test("cold worlds freeze over, and dry ones are all desert", () => {
	const cold = survey({ kelvin: 200 })
	expect(shareOf({ names: PASTA.LAND, zones: cold.land, found: /^ice$/ })).toBeCloseTo(1)
	expect(shareOf({ names: PASTA.SEA, zones: cold.sea, found: /permanent/ })).toBeCloseTo(1)
	const dry = survey({ water: 0 })
	expect(shareOf({ names: PASTA.LAND, zones: dry.land, found: /hyperarid/ })).toBeCloseTo(1)
	expect(dry.sea).toHaveLength(0)
})

test("temperature words follow the average and the seasons", () => {
	expect(PASTA.word({ kelvin: 288, hottest: 308, coldest: 261 })).toBe("temperate")
	expect(PASTA.word({ kelvin: 300, hottest: 305, coldest: 295 })).toBe("tropical")
	expect(PASTA.word({ kelvin: 240, hottest: 260, coldest: 220 })).toBe("frozen")
	expect(PASTA.word({ kelvin: 300, hottest: 340, coldest: 250 })).toBe("hyperseasonal")
	expect(PASTA.word({ kelvin: 737, hottest: 740, coldest: 735 })).toBe("scorching")
})

test("every climate zone has its own color", () => {
	expect(CLIMATE_TOKENS.Land).toHaveLength(PASTA.LAND.length)
	expect(CLIMATE_TOKENS.Sea).toHaveLength(PASTA.SEA.length)
	expect(new Set([...CLIMATE_TOKENS.Land, ...CLIMATE_TOKENS.Sea]).size).toBe(PASTA.LAND.length + PASTA.SEA.length)
})
