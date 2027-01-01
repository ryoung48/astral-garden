export type SearchPart = { first: number; offset: Int32Array; words: Uint32Array; rank: Uint8Array }

export type SearchIndex = { systemCount: number; parts: SearchPart[] }

export type PartParams = { seed: string; first: number; count: number; homes: Int32Array }

export type RunParams = SearchIndex & { picks: Uint32Array }

export type Found = { systems: Int32Array; entities: Int16Array; counts: Uint32Array }
