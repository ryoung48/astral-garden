import type { Stars } from "@/model/star/types"
import type { Belts } from "@/model/system/belts/types"
import type { Bodies } from "@/model/system/bodies/types"
import type { Conditions } from "@/model/system/conditions/types"
import type { Batch, Columns, TableParams } from "@/model/system/generator/types"
import { LAYOUT } from "@/model/system/generator/layout"
import type { Moons } from "@/model/system/moons/types"
import type { System } from "@/model/system/types"

const NONE = -1
const ENDLESS = 1e29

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
	trojanAngle: [37, Int8Array],
	age: [45, Float64Array],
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
	for (let row = 0; row < column.length; row++) if (column[row]! > ENDLESS) column[row] = Number.POSITIVE_INFINITY
}

function stars({ batch, at }: { batch: Batch; at: number }): Stars {
	const count = new Int32Array(batch.systems)[at * LAYOUT.SYSTEM]!
	const buffer = batch.systems.slice((at * LAYOUT.SYSTEM + LAYOUT.STARS) * 4, (at * LAYOUT.SYSTEM + LAYOUT.REGIONS) * 4)
	return { count, ..._table({ columns: STAR, buffer, rows: Array.from({ length: count }, (_, star) => star), words: LAYOUT.STAR }) }
}

function system({ batch, at }: { batch: Batch; at: number }): System {
	const head = new Int32Array(batch.systems, at * LAYOUT.SYSTEM * 4, LAYOUT.SYSTEM)
	const table = new Int32Array(batch.bodies)
	const rows: number[] = []
	for (let row = head[4]!; row !== NONE; row = table[row * LAYOUT.BODY + 32]!) rows.push(row)
	const placeOf = new Map(rows.map((row, body) => [row, body]))
	const word = (row: number, offset: number) => table[row * LAYOUT.BODY + offset]!
	const rocks = rows.flatMap((row, body) => (word(row, 40) === NONE ? [] : [{ body, belt: word(row, 40) }]))
	const around = rows.flatMap((row, body) => Array.from({ length: word(row, 39) }, (_, moon) => ({ body, moon: word(row, 38) + moon })))
	const bodies: Bodies = {
		count: rows.length,
		center: Int8Array.from(rows, (row) => (head[0] === 0 ? 0 : head[LAYOUT.REGIONS + word(row, 35) * LAYOUT.REGION]!)),
		sharedWith: Int16Array.from(rows, (row) => placeOf.get(word(row, 36)) ?? NONE),
		..._table({ columns: BODY, buffer: batch.bodies, rows, words: LAYOUT.BODY }),
	}
	_endless(bodies.axis)
	_endless(bodies.years)
	return {
		stars: stars({ batch, at }),
		bodies,
		belts: {
			count: rocks.length,
			body: Uint16Array.from(rocks, ({ body }) => body),
			..._table({ columns: BELT, buffer: batch.belts, rows: rocks.map(({ belt }) => belt), words: LAYOUT.BELT }),
		},
		moons: {
			count: around.length,
			body: Uint16Array.from(around, ({ body }) => body),
			..._table({ columns: MOON, buffer: batch.moons, rows: around.map(({ moon }) => moon), words: LAYOUT.MOON }),
		},
	}
}

export const DECODE = { stars, system }
