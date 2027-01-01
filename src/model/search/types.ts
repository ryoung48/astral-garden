export type SearchPart = { offset: Int32Array; words: Uint32Array; rank: Uint8Array }

export type SearchIndex = { parts: SearchPart[] }

export type PartParams = { seed: string; first: number; count: number; homes: Int32Array }

export type RunParams = SearchIndex & { picks: Uint32Array }

export type Found = { systems: Int32Array; entities: Int16Array; counts: Uint32Array }
