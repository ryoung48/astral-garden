import type { EntityRef } from "@/model/system/entities/types"

export type ScoredRef = EntityRef & { score: number }

export type Choice = { label: string; note?: string; words?: string }

export type Bits = (ref: ScoredRef) => number

type Group = { title: string; about: "star" | "world"; every?: boolean; choices: Choice[] }

export type Facet = Group & ({ bits: Bits } | { choice: (ref: EntityRef) => number })

export type Option = Choice & { id: number; facet: number; about: string }

export type Placement = { word: number; shift: number; masks: number[]; star: boolean; every: boolean }

export type PickParams = { picks: Uint32Array; option: number }

export type FindParams = { text: string }

export type RowParams = { words: Uint32Array; from: number; picks: Uint32Array; place: Placement }

export type WriteParams = ScoredRef & { words: Uint32Array; row: number }
