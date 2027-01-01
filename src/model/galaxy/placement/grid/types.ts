import type { Positions } from "@/model/galaxy/types"

export type Grid = { cellSize: number; side: number; head: Int32Array; next: Int32Array; points: Positions }

export type GridParams = { cellSize: number; extent: number; points: Positions }

export type PointParams = { grid: Grid; index: number }

export type NearParams = { grid: Grid; x: number; y: number; ignore: number }

export type ColumnParams = { grid: Grid; value: number }

export type WithinParams = { grid: Grid; x: number; y: number; found: number[] }
