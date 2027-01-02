import type { Batch } from "@/model/system/generator/types"

export type SearchPart = { first: number; offset: Int32Array; words: Uint32Array; rank: Uint8Array }

export type SearchIndex = { systemCount: number; parts: SearchPart[] }

export type PartParams = { batch: Batch; first: number; count: number }

export type RunParams = SearchIndex & { picks: Uint32Array }

export type Found = { systems: Int32Array; entities: Int16Array; counts: Uint32Array }
