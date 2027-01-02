import { SYSTEM } from "@/model/system"
import type { AppendParams, AtlasRef, Column, Part, PartParams, Rows, Table } from "@/model/system/atlas/types"
import { ROOM } from "@/model/system/room"
import type { Generated, System } from "@/model/system/types"

const GROUPS = ["stars", "bodies", "belts", "moons"] as const
const FIRST_ROWS = 1024

function _empty(count: number): Table {
	return { offset: new Int32Array(count + 1), columns: {} }
}

function _sized(column: Column, length: number): Column {
	const sized = new (column.constructor as new (length: number) => Column)(length)
	sized.set(column.subarray(0, length))
	return sized
}

function _append({ table: { offset, columns }, rows, at }: AppendParams): void {
	const start = offset[at]!
	const end = start + rows.count
	offset[at + 1] = end
	for (const name in rows) {
		const values = rows[name]!
		if (typeof values === "number") continue
		let column = columns[name] ?? _sized(values.subarray(0, 0), FIRST_ROWS)
		if (column.length < end) column = _sized(column, Math.max(end, column.length * 2))
		for (let row = 0; row < rows.count; row++) column[start + row] = values[row]!
		columns[name] = column
	}
}

function part({ seed, first, count, homes }: PartParams): Part {
	const tables: Part = { stars: _empty(count), bodies: _empty(count), belts: _empty(count), moons: _empty(count) }
	const room = ROOM.create()
	for (let at = 0; at < count; at++) {
		const system = SYSTEM.generate({ room, seed, system: first + at, capital: homes.includes(first + at) })
		for (const group of GROUPS) _append({ table: tables[group], rows: system[group], at })
	}
	for (const group of GROUPS) {
		const { offset, columns } = tables[group]
		for (const name in columns) columns[name] = _sized(columns[name]!, offset[count]!)
	}
	return tables
}

function buffers(tables: Part): ArrayBuffer[] {
	return GROUPS.flatMap((group) => [tables[group].offset, ...Object.values(tables[group].columns)].map((column) => column.buffer as ArrayBuffer))
}

function _rows({ offset, columns }: Table, at: number): Rows {
	const start = offset[at]!
	const end = offset[at + 1]!
	const rows: Rows = { count: end - start }
	for (const name in columns) rows[name] = columns[name]!.subarray(start, end)
	return rows
}

function system({ atlas: { partSize, parts }, system: index }: AtlasRef): System {
	const tables = parts[Math.floor(index / partSize)]!
	return Object.fromEntries(GROUPS.map((group) => [group, _rows(tables[group], index % partSize)])) as Generated
}

export const ATLAS = { part, buffers, system }
