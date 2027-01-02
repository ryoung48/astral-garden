import type { Batch } from "@/model/system/generator/types"

export type BatchRef = { batch: Batch; at: number }

export type Columns<T> = { [K in keyof T]: [word: number, column: new (length: number) => T[K]] }

export type TableParams<T> = { columns: Columns<T>; buffer: ArrayBuffer; from?: number; rows: number[]; words: number }

export type HeadTableParams<T> = BatchRef & Omit<TableParams<T>, "buffer" | "from" | "rows"> & { count: number; first: number }

export type Plan = {
	name: string
	word: number
	Column: { new (length: number): Uint8Array; BYTES_PER_ELEMENT: number }
	real: boolean
}[]

export type Views = { whole: Int32Array; real: Float32Array }
