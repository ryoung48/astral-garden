import { ECONOMY } from "@/model/economy"
import { PROSPECTS } from "@/model/economy/prospects"
import { RULES } from "@/model/economy/rules"
import type { Rules } from "@/model/economy/rules/types"
import { SPECIALTIES } from "@/model/economy/specialties"
import type { Economy } from "@/model/economy/types"
import { WARES } from "@/model/economy/wares"
import { GALAXY } from "@/model/galaxy"
import { SIZES } from "@/model/galaxy/sizes"
import type { SizeId } from "@/model/galaxy/sizes/types"
import { WORLD } from "@/model/world"
import type { Task } from "./types"

type Job = { seed: string; size: SizeId; years: number; blight: number; rules: Rules }
type Run = {
	nations: number
	years: number
	samples: Float64Array
	monthly: Float64Array
	shortYears: Uint32Array
	spells: Uint32Array
	recovered: Uint32Array
	longest: Uint32Array
	shortAt: Uint32Array
	specialties: Uint32Array
	restless: number
	hungry: number
	shrunk: number
	alone: number
	primitives: number
	lowest: Float64Array
	buildMs: number
	runMs: number
}

const EVERY = 25
const TRACKED = [2, 4, 6]
const COLUMNS = ["systems", "colonies", "people", "fullness", "stability", "restless", "output"] as const
const WATCHED = [WARES.ENERGY, WARES.FOOD, WARES.GOODS, WARES.ALLOYS]
const SHORT_BELOW = 0.99
const RESTLESS_BELOW = 40
const BLIGHT_YEARS = 20

function jobs({ seed = "starreach", galaxies = "8", size = SIZES.DEFAULT, years = "300", blight = "0", ...changes }: Record<string, string>): Job[] {
	const rules = RULES.from(changes)
	return Array.from({ length: Number(galaxies) }, (_, at) => ({
		seed: at === 0 ? seed : `${seed}${at}`,
		size: size as SizeId,
		years: Number(years),
		blight: Number(blight),
		rules,
	}))
}

function _sample(economy: Economy, into: Float64Array): void {
	const { home, next, people, room, stability, world, made } = economy
	for (let nation = 0; nation < home.length; nation++) {
		let colonies = 0
		let total = 0
		let space = 0
		let calm = 0
		let restless = 0
		for (let colony = home[nation]!; colony !== ECONOMY.NONE; colony = next[colony]!) {
			colonies++
			total += people[colony]!
			space += room[colony]!
			calm += stability[colony]!
			restless += Number(stability[colony]! < RESTLESS_BELOW)
		}
		let output = 0
		for (let ware = 0; ware < WARES.COUNT; ware++) output += made[nation * WARES.COUNT + ware]!
		into.set([world.held[nation]!, colonies, total, total / space, calm / colonies, restless, output], nation * COLUMNS.length)
	}
}

function _totals(sample: Float64Array): Float64Array {
	return Float64Array.from(TRACKED, (column) => sample.reduce((sum, value, at) => sum + (at % COLUMNS.length === column ? value : 0), 0))
}

function run({ seed, size, years, blight, rules }: Job): Run {
	const began = performance.now()
	const galaxy = GALAXY.generate({ seed, shape: "spiral_2", size })
	const prospects = PROSPECTS.of({ galaxy, seed, marginal: rules.marginalRoom > 0 })
	const economy = ECONOMY.create({ world: WORLD.create({ galaxy, seed }), prospects, rules })
	const nations = galaxy.homes.length
	const marks = Math.floor(years / EVERY) + 1
	const width = nations * COLUMNS.length
	const samples = new Float64Array(marks * width)
	const monthly = new Float64Array(marks * 4 * WARES.COUNT)
	const count = () => new Uint32Array(WARES.COUNT)
	const found = { shortYears: count(), spells: count(), recovered: count(), longest: count() }
	const shortAt = new Uint32Array(marks * WARES.COUNT)
	const spell = new Uint32Array(nations * WARES.COUNT)
	const peak = new Float64Array(nations)
	const now = new Float64Array(width)
	const before = new Float64Array(TRACKED.length)
	const lowest = new Float64Array(TRACKED.length).fill(Number.POSITIVE_INFINITY)
	let kept: Float64Array | null = null
	let hungry = 0
	const built = performance.now()
	let runMs = 0
	for (let year = 1; year <= years; year++) {
		if (blight > 0 && year === blight) {
			_sample(economy, now)
			before.set(_totals(now))
			kept = economy.stations.slice()
			economy.stock.fill(0)
		}
		if (kept && year < blight + BLIGHT_YEARS) economy.stations.fill(0)
		if (kept && year === blight + BLIGHT_YEARS) economy.stations.set(kept)
		const from = performance.now()
		ECONOMY.advance({ economy, years: 1 })
		runMs += performance.now() - from
		if (kept) {
			_sample(economy, now)
			for (const [at, value] of _totals(now).entries()) lowest[at] = Math.min(lowest[at]!, value)
		}
		const mark = year === 1 ? 0 : year % EVERY === 0 ? year / EVERY : -1
		if (mark >= 0) {
			_sample(economy, samples.subarray(mark * width, (mark + 1) * width))
			for (const [column, table] of [economy.made, economy.need, economy.spare, economy.stock].entries())
				for (let at = 0; at < table.length; at++) monthly[(mark * 4 + column) * WARES.COUNT + (at % WARES.COUNT)]! += table[at]! / nations
		}
		for (let at = 0; at < spell.length; at++) {
			const ware = at % WARES.COUNT
			if (economy.met[at]! < SHORT_BELOW) {
				if (spell[at]!++ === 0) found.spells[ware]!++
				found.shortYears[ware]!++
				found.longest[ware] = Math.max(found.longest[ware]!, spell[at]!)
				if (mark >= 0) shortAt[mark * WARES.COUNT + ware]!++
			} else if (spell[at]! > 0) {
				found.recovered[ware]!++
				spell[at] = 0
			}
		}
	}
	_sample(economy, now)
	const specialties = new Uint32Array(SPECIALTIES.LABELS.length + 1)
	for (let colony = 0; colony < economy.colonies; colony++) specialties[economy.specialty[colony]! + 1]!++
	for (let nation = 0; nation < nations; nation++) {
		for (let mark = 0; mark < marks; mark++) peak[nation] = Math.max(peak[nation]!, samples[mark * width + nation * COLUMNS.length + 2]!)
		hungry += Number(economy.met[nation * WARES.COUNT + WARES.FOOD]! < SHORT_BELOW)
	}
	return {
		nations,
		years,
		samples,
		monthly,
		...found,
		shortAt,
		specialties,
		restless: economy.stability.subarray(0, economy.colonies).filter((calm) => calm < RESTLESS_BELOW).length / economy.colonies,
		hungry,
		shrunk: peak.filter((most, nation) => now[nation * COLUMNS.length + 2]! < most * 0.95).length,
		alone: Array.from(now).filter((value, at) => at % COLUMNS.length === 1 && value === 1).length,
		lowest: lowest.map((value, at) => value / nations / (before[at]! / nations)),
		primitives: prospects.primitive.reduce((sum, primitive) => sum + primitive, 0),
		buildMs: built - began,
		runMs,
	}
}

function _spread(values: number[]): string {
	const sorted = values.toSorted((a, b) => a - b)
	const at = (share: number) => sorted[Math.round(share * (sorted.length - 1))]!
	return [0, 0.5, 1].map((share) => at(share).toFixed(at(share) < 10 ? 1 : 0)).join("/")
}

function report(runs: Run[]): string {
	const { years } = runs[0]!
	const nations = runs.reduce((sum, run) => sum + run.nations, 0)
	const total = (of: (run: Run) => number) => runs.reduce((sum, run) => sum + of(run), 0)
	const marks = Array.from({ length: Math.floor(years / EVERY) + 1 }, (_, mark) => mark)
	const pad = (cells: (string | number)[]) => cells.map((cell) => String(cell).padEnd(16)).join("")
	const values = (mark: number, column: number) =>
		runs.flatMap((run) => Array.from({ length: run.nations }, (_, nation) => run.samples[(mark * run.nations + nation) * COLUMNS.length + column]!))
	const flow = (mark: number, table: number, ware: number) => total((run) => run.monthly[(mark * 4 + table) * WARES.COUNT + ware]! * run.nations) / nations
	return [
		`${runs.length} galaxies, ${nations} empires, ${years} years. Least/middle/most across empires:`,
		pad(["year", ...COLUMNS]),
		...marks.map((mark) => pad([mark * EVERY || 1, ...COLUMNS.map((_, column) => _spread(values(mark, column)))])),
		"",
		"Average empire a month, made/needed (and wasted once the stockpile is full):",
		pad(["year", ...WARES.LABELS.map((label) => label.slice(0, 14))]),
		...marks.map((mark) => pad([mark * EVERY || 1, ...WARES.LABELS.map((_, ware) => [0, 1, 2].map((table) => flow(mark, table, ware).toFixed(0)).join("/"))])),
		"",
		"Empires short that year:",
		pad(["year", ...WATCHED.map((ware) => WARES.LABELS[ware]!)]),
		...marks.map((mark) => pad([mark * EVERY || 1, ...WATCHED.map((ware) => total((run) => run.shortAt[mark * WARES.COUNT + ware]!))])),
		"",
		pad(["", "share of years", "spells", "recovered", "longest (years)"]),
		...WATCHED.map((ware) =>
			pad([
				WARES.LABELS[ware]!,
				`${((100 * total((run) => run.shortYears[ware]!)) / nations / years).toFixed(1)}%`,
				total((run) => run.spells[ware]!),
				total((run) => run.recovered[ware]!),
				Math.max(...runs.map((run) => run.longest[ware]!)),
			]),
		),
		"",
		`Specialties: ${["none", ...SPECIALTIES.LABELS].map((label, at) => `${label} ${total((run) => run.specialties[at]!)}`).join(", ")}`,
		`At the end: ${total((run) => run.hungry)} empires hungry, ${total((run) => run.shrunk)} more than 5% below their peak population, ${((100 * total((run) => run.restless)) / runs.length).toFixed(1)}% of colonies restless`,
		...(runs[0]!.lowest[0] === Number.POSITIVE_INFINITY
			? []
			: [
					`Blight (no stockpile, no stations for ${BLIGHT_YEARS} years), lowest point against the year before: ${TRACKED.map((column, at) => `${COLUMNS[column]} ${((100 * total((run) => run.lowest[at]!)) / runs.length).toFixed(0)}%`).join(", ")}`,
				]),
		`Empires with only their homeworld: ${total((run) => run.alone)}`,
		`Worlds left to primitives: ${(total((run) => run.primitives) / runs.length).toFixed(1)} per galaxy`,
		`Per galaxy: ${(total((run) => run.buildMs) / runs.length).toFixed(0)} ms to build, ${(total((run) => run.runMs) / runs.length).toFixed(1)} ms to run ${years} years`,
	].join("\n")
}

export const TASK: Task<Job, Run> = { jobs, run, report }
