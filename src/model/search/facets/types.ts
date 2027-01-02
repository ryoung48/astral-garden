import type { EntityRef } from "@/model/system/entities/types"

export type ScoredRef = EntityRef & { score: number }

export type Choice = { label: string; note?: string; words?: string }

export type Facet = { title: string; about: "star" | "world"; every?: boolean; choices: Choice[]; bits: (ref: ScoredRef) => number }

export type Option = Choice & { id: number; facet: number; about: string }

export type Placement = { word: number; shift: number; mask: number; star: boolean; every: boolean }

export type PickParams = { picks: Uint32Array; option: number }

export type FindParams = { text: string }

export type WriteParams = ScoredRef & { words: Uint32Array; row: number }
