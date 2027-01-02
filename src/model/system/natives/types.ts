import type { Stage } from "@/model/biosphere/types"
import type { EntityRef } from "@/model/system/entities/types"
import type { System } from "@/model/system/types"
import type { Rng } from "@/shared/random/types"

export type SettleParams = { system: System; seed: string; capital: boolean }

export type StageParams = { ref: EntityRef; stage: Stage }

export type TameParams = { system: System; rng: (entity: number) => Rng }
