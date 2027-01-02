import { BELTS } from "@/model/system/belts"
import { BODIES } from "@/model/system/bodies"
import { MOONS } from "@/model/system/moons"
import type { Capacities, ClearParams, Room, Rows, RowsParams } from "@/model/system/room/types"

const GROWTH = 2
const columnsByRows = new WeakMap<Rows, Uint8Array[]>()

function create({ bodies, belts, moons }: Capacities = { bodies: 0, belts: 0, moons: 0 }): Room {
	return { bodies: BODIES.create(bodies), belts: BELTS.create(belts), moons: MOONS.create(moons) }
}

function _columnsOf(rows: Rows): Uint8Array[] {
	const known = columnsByRows.get(rows)
	if (known) return known
	const columns = Object.values(rows).filter((column) => ArrayBuffer.isView(column)) as unknown as Uint8Array[]
	columnsByRows.set(rows, columns)
	return columns
}

function _cleared<T extends Rows>({ rows, capacity, create }: RowsParams<T>): T {
	const columns = _columnsOf(rows)
	const held = columns[0]!.length
	if (held < capacity) return create(Math.max(capacity, held * GROWTH))
	for (const column of columns) column.fill(0, 0, rows.count)
	rows.count = 0
	return rows
}

function clear({ room, capacities }: ClearParams): Room {
	if (!room) return create(capacities)
	const used = room.bodies.count
	room.bodies = _cleared({ rows: room.bodies, capacity: capacities.bodies, create: BODIES.create })
	room.bodies.sharedWith.fill(BODIES.ALONE, 0, used)
	room.belts = _cleared({ rows: room.belts, capacity: capacities.belts, create: BELTS.create })
	room.moons = _cleared({ rows: room.moons, capacity: capacities.moons, create: MOONS.create })
	return room
}

export const ROOM = { create, clear }
