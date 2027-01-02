import type { Sunlight } from "@/model/climate/types"
import type { Rng } from "@/shared/random/types"

export type HeatParams = { size: number; age: number; density: number; moonSizes: number; isMoon: boolean }

export type SettleParams = { rng: Rng; type: number; kind: number; zone: number; tidal: number; heat: number }

export type CrustedParams = { size: number; age: number }

export type MoltenParams = { type: number; kind: number; size: number; age: number }

export type MatureParams = SettleParams & { size: number; sun: Pick<Sunlight, "age" | "protostar" | "primordial"> }

export type MeltParams = { kind: number; stress: number }

export type GiantParams = { mass: number; age: number }

export type KneadedParams = { stress: number; residual: number }

export type SurgedParams = KneadedParams & { rng: Rng; type: number; kind: number }
