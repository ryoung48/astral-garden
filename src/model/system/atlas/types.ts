import type { Generated } from "@/model/system/types"

export type Column = Float64Array | Float32Array | Int16Array | Uint16Array | Int8Array | Uint8Array

export type Rows = { count: number; [column: string]: Column | number }

export type Table = { offset: Int32Array; columns: Record<string, Column> }

export type Part = Record<keyof Generated, Table>

export type Atlas = { partSize: number; parts: Part[] }

export type PartParams = { seed: string; first: number; count: number; homes: Int32Array }

export type AppendParams = { table: Table; rows: Rows; at: number }

export type AtlasRef = { atlas: Atlas; system: number }
