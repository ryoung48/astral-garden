import type { Batch } from "@/model/system/generator/types"

export type BatchRef = { batch: Batch; at: number }

export type Columns<T> = { [K in keyof T]: [word: number, column: new (length: number) => T[K]] }

export type TableParams<T> = { columns: Columns<T>; buffer: ArrayBuffer; rows: number[]; words: number }

export type HeadTableParams<T> = BatchRef & Omit<TableParams<T>, "buffer" | "rows"> & { count: number; first: number; end: number }
