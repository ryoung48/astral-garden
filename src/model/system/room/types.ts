import type { Belts } from "@/model/system/belts/types"
import type { Bodies } from "@/model/system/bodies/types"
import type { Moons } from "@/model/system/moons/types"

export type Room = { bodies: Bodies; belts: Belts; moons: Moons }

export type Capacities = Record<keyof Room, number>

export type ClearParams = { room?: Room; capacities: Capacities }

export type Rows = { count: number }

export type RowsParams<T extends Rows> = { rows: T; capacity: number; create: (capacity: number) => T }
