import type { StarType } from "@/model/star/spectrum/types"
import type { Rng } from "@/shared/random/types"

export type Parent = StarType & { mass: number }

export type CompanionType = StarType & { fixedMass: number; massShare: number }

export type ParentParams = { rng: Rng; parent: Parent }

export type CompanionParams = ParentParams & { close: boolean }

export type MethodParams = { rng: Rng; table: Uint8Array; modifier: number }
