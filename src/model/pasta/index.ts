import type { GrowthCurve, MonthsParams, SeaYear, TotalParams, WordParams, Year } from "@/model/pasta/types"

const LAND = [
	"tropical forest",
	"tropical moist savanna",
	"tropical dry savanna",
	"quasitropical forest",
	"quasitropical moist savanna",
	"quasitropical dry savanna",
	"tropical twilight",
	"subtropical",
	"temperate",
	"boreal",
	"mediterranean",
	"cold semiarid",
	"tundra",
	"ice",
	"supertropical",
	"swelter",
	"paramediterranean",
	"hot semiarid",
	"parch",
	"extratropical",
	"extracontinental",
	"extramediterranean",
	"extraseasonal semiarid",
	"pulse",
	"semidesert",
	"hyperarid desert",
	"cold barren",
	"hot barren",
	"extraseasonal barren",
] as const
const SEA = [
	"permanent sea ice",
	"seasonal sea ice",
	"dark seasonal sea ice",
	"dark ocean",
	"cool ocean",
	"tropical ocean",
	"hot ocean",
	"torrid ocean",
	"extraseasonal ocean",
] as const

const land = (name: (typeof LAND)[number]) => LAND.indexOf(name)
const sea = (name: (typeof SEA)[number]) => SEA.indexOf(name)

const KELVIN = 273.15
const MONTH_DAYS = 30
const ENDLESS = 1e6
const LONG_PAUSE = 1250
const FULL_MONTH = 450
const LEAST = 0.001
const FULL_SOIL = 500
const DRYING_SOIL = 250
const SOIL_YEARS = 3

const GROWTH: GrowthCurve = { base: 5, best: 25, fading: 40, top: 50 }
const HARDY: GrowthCurve = { base: 0, best: 20, fading: 40, top: 60 }
const LIGHT: GrowthCurve = { base: 20, best: 220, fading: Number.POSITIVE_INFINITY, top: Number.POSITIVE_INFINITY }
const FAINT: GrowthCurve = { base: 0, best: 200, fading: Number.POSITIVE_INFINITY, top: Number.POSITIVE_INFINITY }
const LIGHT_PER_DEGREE = 10

const BARREN = 50
const MARGINAL = 350
const BOREAL = 1300
const COOL_WINTER = 17
const COLD_WINTER = 0
const HOT_SUMMER = 40
const TORRID_SUMMER = 60
const BOILING_SUMMER = 90
const FOREST = 0.75
const MOIST = 0.5
const SEMIARID = 0.2
const SEMIDESERT = 0.06
const DRY_SUMMER = 0.8

const SEA_FREEZES = -2
const TROPICAL_SEA = 18
const HOT_SEA = 40
const TORRID_SEA = 60

const CRYOGENIC = -100
const COLD = 5
const SCORCHING = 100

const sum = (values: Float64Array) => values.reduce((total, value) => total + value, 0)

function _growth({ months, length, curve: { base, best, fading, top } }: MonthsParams): Float64Array {
	const most = best - base
	return months.map((value) => {
		const grown = value > fading ? most - (most / (top - fading)) * (value - fading) : Math.min(most, value - base)
		return Math.max(0, grown) * MONTH_DAYS * length
	})
}

function _pauses(pauses: Float64Array): Float64Array {
	const count = pauses.length
	if (pauses.every((pause) => pause > 0)) return new Float64Array(count).fill(ENDLESS)
	const totals = new Float64Array(count)
	const start = pauses.indexOf(0)
	for (let step = 1; step <= count; step++) {
		const month = (start + step) % count
		totals[month] = pauses[month]! > 0 ? pauses[month]! + totals[(month + count - 1) % count]! : 0
	}
	for (let step = count - 1; step > 0; step--) {
		const month = (start + step) % count
		const next = (month + 1) % count
		if (pauses[month]! > 0 && pauses[next]! > 0) totals[month] = totals[next]!
	}
	return totals
}

function _season({ growth, pauses }: TotalParams): number {
	if (growth.every((value) => value > 0)) return ENDLESS
	let longest = 0
	let run = 0
	for (let step = 0; step < 2 * growth.length; step++) {
		const month = step % growth.length
		if (growth[month]! > 0) run += growth[month]!
		else if (pauses[month]! > LONG_PAUSE) run = 0
		longest = Math.max(longest, run)
	}
	const whole = sum(growth)
	return longest > whole && pauses.every((pause) => pause <= LONG_PAUSE) ? ENDLESS : Math.min(longest, whole)
}

function _evaporation({ rain, demand }: Pick<Year, "rain" | "demand">): Float64Array {
	const evaporated = new Float64Array(rain.length)
	let soil = 0
	for (let step = 0; step < SOIL_YEARS * rain.length; step++) {
		const month = step % rain.length
		const lacking = demand[month]! - rain[month]!
		const drawn = lacking > 0 ? Math.min(soil, (lacking * Math.min(soil, DRYING_SOIL)) / DRYING_SOIL) : lacking
		evaporated[month] = lacking > 0 ? rain[month]! + drawn : demand[month]!
		soil = Math.min(FULL_SOIL, soil - drawn)
	}
	return evaporated
}

function _lit({ light, length, curve }: { light: Float64Array; length: number; curve: GrowthCurve }): Float64Array {
	return _growth({ months: light, length, curve }).map((value) => value / LIGHT_PER_DEGREE)
}

function _everGrowing(growth: Float64Array): Float64Array {
	return growth.map((value) => (value > 0 ? 0 : ENDLESS))
}

function classifyLand({ celsius, rain, demand, light, length, boils }: Year): number {
	const winter = Math.min(...celsius)
	const summer = Math.max(...celsius)
	const evaporated = _evaporation({ rain, demand })
	const wetness = sum(evaporated) / Math.max(LEAST, sum(demand))
	if (summer < 0) return sum(rain) > 1 ? land("ice") : land("hyperarid desert")

	const warmth = _growth({ months: celsius, length, curve: GROWTH })
	const hardiness = _growth({ months: celsius, length, curve: HARDY })
	const brightness = _lit({ light, length, curve: LIGHT })
	const glimmer = _lit({ light, length, curve: FAINT })
	const growth = warmth.map((value, month) => Math.min(value, brightness[month]!))
	const hardy = hardiness.map((value, month) => Math.min(value, glimmer[month]!))
	const lost = hardy.map((value) => Math.max(0, FULL_MONTH * length - value))
	const pauses = _pauses(lost)
	const season = _season({ growth, pauses })
	const barren = _season({ growth: hardy, pauses: _everGrowing(hardy) }) < BARREN

	if (wetness < SEMIARID && !barren) return land(wetness < SEMIDESERT ? "hyperarid desert" : "semidesert")
	const growing = Math.max(LEAST, sum(growth))
	const during = (values: Float64Array) => values.reduce((total, value, month) => total + (value * growth[month]!) / growing, 0)
	const steady = Math.max(...pauses) < LONG_PAUSE
	const marginal = !steady && season < MARGINAL
	const mild = winter > COOL_WINTER
	const boiling = summer > boils || summer > BOILING_SUMMER
	const torrid = boiling || summer > TORRID_SUMMER
	const warm = !boiling && summer < HOT_SUMMER
	const semiarid = during(evaporated) / Math.max(LEAST, during(demand)) < MOIST
	const savanna = wetness < FOREST
	const dryGrowth = during(rain) / Math.max(LEAST, sum(evaporated) / evaporated.length) < DRY_SUMMER

	if (mild && warm) {
		if (barren || marginal) return land("tropical twilight")
		if (semiarid) return land(steady ? "tropical dry savanna" : "quasitropical dry savanna")
		if (savanna) return land(steady ? "tropical moist savanna" : "quasitropical moist savanna")
		return land(steady ? "tropical forest" : "quasitropical forest")
	}
	if (warm) {
		if (barren) return land("cold barren")
		if (marginal) return land("tundra")
		if (dryGrowth) return land("mediterranean")
		if (semiarid) return land("cold semiarid")
		if (steady && winter >= COLD_WINTER) return land("subtropical")
		return land(season > BOREAL ? "temperate" : "boreal")
	}
	if (mild) {
		if (barren) return land("hot barren")
		if (marginal) return land("parch")
		if (dryGrowth) return land("paramediterranean")
		if (semiarid) return land("hot semiarid")
		return land(steady && !torrid ? "supertropical" : "swelter")
	}
	if (barren) return land("extraseasonal barren")
	if (marginal) return land("pulse")
	if (dryGrowth) return land("extramediterranean")
	if (semiarid) return land("extraseasonal semiarid")
	return land(steady && !torrid && winter >= COLD_WINTER ? "extratropical" : "extracontinental")
}

function classifySea({ celsius, light, length }: SeaYear): number {
	const winter = Math.min(...celsius)
	const summer = Math.max(...celsius)
	const glimmer = _lit({ light, length, curve: FAINT })
	const dark = _season({ growth: glimmer, pauses: _everGrowing(glimmer) }) < BARREN
	if (summer < SEA_FREEZES) return sea("permanent sea ice")
	if (winter < SEA_FREEZES) return sea(dark ? "dark seasonal sea ice" : "seasonal sea ice")
	if (dark) return sea("dark ocean")
	if (summer > TORRID_SEA) return sea("torrid ocean")
	if (summer > HOT_SEA) return sea(winter > TROPICAL_SEA ? "hot ocean" : "extraseasonal ocean")
	return sea(winter > TROPICAL_SEA ? "tropical ocean" : "cool ocean")
}

function word({ kelvin, hottest, coldest }: WordParams): string {
	const average = kelvin - KELVIN
	const summer = hottest - KELVIN
	const winter = coldest - KELVIN
	if (summer < 0) return average < CRYOGENIC ? "cryogenic" : "frozen"
	if (winter > SCORCHING) return "scorching"
	const mild = winter > COOL_WINTER
	if (summer < HOT_SUMMER) return mild ? "tropical" : average < COLD ? "cold" : "temperate"
	if (mild) return summer > BOILING_SUMMER ? "boiling" : summer > TORRID_SUMMER ? "torrid" : "hot"
	return summer > TORRID_SUMMER || winter < COLD_WINTER ? "hyperseasonal" : "superseasonal"
}

export const PASTA = { LAND, SEA, classifyLand, classifySea, word }
