import type { Stars } from "@/model/star/types"
import type { Belts } from "@/model/system/belts/types"
import type { Bodies } from "@/model/system/bodies/types"
import type { Conditions } from "@/model/system/conditions/types"
import type { BatchRef, Columns, HeadTableParams, Plan, TableParams, Views } from "@/model/system/generator/decode/types"
import { LAYOUT } from "@/model/system/generator/layout"
import type { Moons } from "@/model/system/moons/types"
import type { Regions } from "@/model/system/regions/types"
import type { System } from "@/model/system/types"

const { SYSTEM, NONE } = LAYOUT
const MOST_STARS = (SYSTEM.regions - SYSTEM.stars) / LAYOUT.STAR.words
const WORD = Int32Array.BYTES_PER_ELEMENT

const CONDITIONS: Columns<Conditions> = {
	material: [3, Uint8Array],
	tilt: [6, Float32Array],
	day: [7, Float32Array],
	lock: [8, Uint8Array],
	pull: [9, Int8Array],
	air: [10, Uint8Array],
	thickness: [11, Uint8Array],
	oddity: [12, Uint8Array],
	hazards: [13, Uint8Array],
	pressure: [14, Float32Array],
	chemistry: [15, Uint8Array],
	liquid: [16, Uint8Array],
	water: [17, Float32Array],
	albedo: [18, Float32Array],
	greenhouse: [19, Float32Array],
	heat: [20, Float32Array],
	surge: [21, Float32Array],
	kelvin: [22, Float32Array],
	hottest: [23, Float32Array],
	coldest: [24, Float32Array],
	life: [25, Uint8Array],
	luck: [26, Uint8Array],
	ecology: [27, Uint8Array],
}
const BODY: Columns<Omit<Bodies, "count" | "center" | "sharedWith">> = {
	...CONDITIONS,
	kind: [0, Uint8Array],
	type: [1, Uint8Array],
	size: [2, Int8Array],
	diameter: [4, Float64Array],
	mass: [5, Float64Array],
	eccentricity: [28, Float64Array],
	inclination: [29, Float64Array],
	axis: [30, Float64Array],
	years: [31, Float64Array],
	trojanAngle: [LAYOUT.BODY.trojan, Int8Array],
	age: [LAYOUT.BODY.age, Float64Array],
}
const MOON: Columns<Omit<Moons, "count" | "body">> = {
	...CONDITIONS,
	kind: [0, Uint8Array],
	type: [1, Uint8Array],
	size: [2, Int8Array],
	diameter: [4, Float64Array],
	mass: [5, Float64Array],
	eccentricity: [28, Float64Array],
	inclination: [29, Float64Array],
	distance: [30, Float64Array],
	days: [31, Float64Array],
}
const STAR: Columns<Omit<Stars, "count">> = {
	parent: [0, Int8Array],
	role: [1, Uint8Array],
	spectral: [2, Uint8Array],
	luminosityClass: [3, Uint8Array],
	subtype: [4, Uint8Array],
	mass: [5, Float64Array],
	diameter: [6, Float64Array],
	temperature: [7, Float64Array],
	luminosity: [8, Float64Array],
	age: [9, Float64Array],
	cleared: [10, Float64Array],
	axis: [11, Float64Array],
	eccentricity: [12, Float64Array],
	inclination: [13, Float64Array],
	years: [14, Float64Array],
}
const REGION: Columns<Omit<Regions, "count">> = {
	center: [0, Int8Array],
	host: [1, Uint8Array],
	innermost: [2, Float64Array],
	outermost: [3, Float64Array],
	mass: [4, Float64Array],
	luminosity: [5, Float64Array],
}
const BELT: Columns<Omit<Belts, "count" | "body">> = {
	inner: [0, Float64Array],
	outer: [1, Float64Array],
	metal: [2, Uint8Array],
	stone: [3, Uint8Array],
	carbon: [4, Uint8Array],
	ice: [5, Uint8Array],
	bulk: [6, Uint8Array],
	richness: [7, Uint8Array],
}

const plans = new WeakMap<object, Plan>()
const views = new WeakMap<ArrayBuffer, Views>()

function _plan(columns: object): Plan {
	const known = plans.get(columns)
	if (known) return known
	const plan = (Object.entries(columns) as [string, [number, Plan[number]["Column"]]][]).map(([name, [word, Column]]) => ({
		name,
		word,
		Column,
		real: Column.BYTES_PER_ELEMENT >= WORD,
	}))
	plans.set(columns, plan)
	return plan
}

function _view(buffer: ArrayBuffer): Views {
	const known = views.get(buffer)
	if (known) return known
	const view = { whole: new Int32Array(buffer), real: new Float32Array(buffer) }
	views.set(buffer, view)
	return view
}

function _table<T extends object>({ columns, buffer, from = 0, rows, words }: TableParams<T>): T {
	const view = _view(buffer)
	const table: Record<string, Uint8Array> = {}
	for (const { name, word, Column, real } of _plan(columns)) {
		const column = new Column(rows.length)
		const source = real ? view.real : view.whole
		for (let row = 0; row < rows.length; row++) column[row] = source[from + rows[row]! * words + word]!
		table[name] = column
	}
	return table as T
}

function _endless(column: Float64Array): void {
	for (let row = 0; row < column.length; row++) if (column[row]! > LAYOUT.ENDLESS) column[row] = Number.POSITIVE_INFINITY
}

function _headTable<T extends object>({ batch, at, count, first, ...table }: HeadTableParams<T>): T & { count: number } {
	const from = at * SYSTEM.words
	const held = _view(batch.systems).whole[from + count]!
	return { count: held, ..._table({ ...table, buffer: batch.systems, from: from + first, rows: Array.from({ length: held }, (_, row) => row) }) }
}

function stars(ref: BatchRef): Stars {
	return _headTable({ ...ref, count: SYSTEM.starCount, first: SYSTEM.stars, columns: STAR, words: LAYOUT.STAR.words })
}

function _regions(ref: BatchRef): Regions {
	return _headTable({ ...ref, count: SYSTEM.regionCount, first: SYSTEM.regions, columns: REGION, words: LAYOUT.REGION.words })
}

function _bodies({ batch, at }: BatchRef): { rows: number[]; word: (row: number, offset: number) => number } {
	const table = _view(batch.bodies).whole
	const word = (row: number, offset: number) => table[row * LAYOUT.BODY.words + offset]!
	const rows: number[] = []
	for (let row = _view(batch.systems).whole[at * SYSTEM.words + SYSTEM.firstBody]!; row !== NONE; row = word(row, LAYOUT.BODY.next)) rows.push(row)
	return { rows, word }
}

function system(ref: BatchRef): System {
	const { batch } = ref
	const { BODY: body } = LAYOUT
	const { rows, word } = _bodies(ref)
	const placeOf = new Map(rows.map((row, place) => [row, place]))
	const rocks = rows.flatMap((row, place) => (word(row, body.belt) === NONE ? [] : [{ place, belt: word(row, body.belt) }]))
	const around = rows.flatMap((row, place) =>
		Array.from({ length: word(row, body.moonCount) }, (_, moon) => ({ place, moon: word(row, body.firstMoon) + moon })),
	)
	const regions = _regions(ref)
	const bodies: Bodies = {
		count: rows.length,
		center: Int8Array.from(rows, (row) => regions.center[word(row, body.region)] ?? 0),
		sharedWith: Int16Array.from(rows, (row) => placeOf.get(word(row, body.sharedWith)) ?? NONE),
		..._table({ columns: BODY, buffer: batch.bodies, rows, words: body.words }),
	}
	_endless(bodies.axis)
	_endless(bodies.years)
	return {
		stars: stars(ref),
		regions,
		bodies,
		belts: {
			count: rocks.length,
			body: Uint16Array.from(rocks, ({ place }) => place),
			..._table({ columns: BELT, buffer: batch.belts, rows: rocks.map(({ belt }) => belt), words: LAYOUT.BELT.words }),
		},
		moons: {
			count: around.length,
			body: Uint16Array.from(around, ({ place }) => place),
			..._table({ columns: MOON, buffer: batch.moons, rows: around.map(({ moon }) => moon), words: LAYOUT.MOON.words }),
		},
	}
}

export const DECODE = { MOST_STARS, stars, system }
