import type { Stars } from "@/model/star/types"
import type { Belts } from "@/model/system/belts/types"
import type { Bodies } from "@/model/system/bodies/types"
import type { Conditions } from "@/model/system/conditions/types"
import type { BatchRef, Columns, HeadTableParams, TableParams } from "@/model/system/generator/decode/types"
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

function _isReal(column: { BYTES_PER_ELEMENT: number }): boolean {
	return column.BYTES_PER_ELEMENT >= 4
}

function _table<T extends object>({ columns, buffer, rows, words }: TableParams<T>): T {
	const whole = new Int32Array(buffer)
	const real = new Float32Array(buffer)
	const entries = Object.entries(columns) as [string, [number, new (length: number) => Uint8Array]][]
	return Object.fromEntries(
		entries.map(([name, [word, Column]]) => {
			const column = new Column(rows.length)
			const source = _isReal(column) ? real : whole
			for (let row = 0; row < rows.length; row++) column[row] = source[rows[row]! * words + word]!
			return [name, column]
		}),
	) as T
}

function _endless(column: Float64Array): void {
	for (let row = 0; row < column.length; row++) if (column[row]! > LAYOUT.ENDLESS) column[row] = Number.POSITIVE_INFINITY
}

function _headTable<T extends object>({ batch, at, count, first, end, ...table }: HeadTableParams<T>): T & { count: number } {
	const from = at * SYSTEM.words
	const held = new Int32Array(batch.systems, from * WORD, SYSTEM.words)[count]!
	const buffer = batch.systems.slice((from + first) * WORD, (from + end) * WORD)
	return { count: held, ..._table({ ...table, buffer, rows: Array.from({ length: held }, (_, row) => row) }) }
}

function stars(ref: BatchRef): Stars {
	return _headTable({ ...ref, count: SYSTEM.starCount, first: SYSTEM.stars, end: SYSTEM.regions, columns: STAR, words: LAYOUT.STAR.words })
}

function _regions(ref: BatchRef): Regions {
	return _headTable({ ...ref, count: SYSTEM.regionCount, first: SYSTEM.regions, end: SYSTEM.words, columns: REGION, words: LAYOUT.REGION.words })
}

function _bodies({ batch, at }: BatchRef): { rows: number[]; word: (row: number, offset: number) => number } {
	const head = new Int32Array(batch.systems, at * SYSTEM.words * WORD, SYSTEM.words)
	const table = new Int32Array(batch.bodies)
	const word = (row: number, offset: number) => table[row * LAYOUT.BODY.words + offset]!
	const rows: number[] = []
	for (let row = head[SYSTEM.firstBody]!; row !== NONE; row = word(row, LAYOUT.BODY.next)) rows.push(row)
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
