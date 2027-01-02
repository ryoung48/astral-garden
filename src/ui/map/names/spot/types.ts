import type { Galaxy } from "@/model/galaxy/types"

export type Spot = { x: number; y: number; angle: number; width: number }

export type FindParams = { galaxy: Galaxy; systems: Int32Array; spacing: number }

export type RunParams = { along: Float32Array; across: Float32Array; order: Int32Array; own: number; row: number; spacing: number }

export type Run = { start: number; end: number }
