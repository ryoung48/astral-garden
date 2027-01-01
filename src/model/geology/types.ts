import type { Rng } from "@/shared/random/types"

export type HeatParams = { size: number; age: number; density: number; moonSizes: number; isMoon: boolean }

export type SettleParams = { rng: Rng; type: number; kind: number; zone: number; tidal: number; heat: number }

export type MoltenParams = { type: number; kind: number; size: number; age: number }
