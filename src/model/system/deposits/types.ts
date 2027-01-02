import type { Table } from "@/model/system/deposits/sites/types"
import type { EntityRef } from "@/model/system/entities/types"
import type { Rng } from "@/shared/random/types"

export type FillParams = EntityRef & { amounts: Uint8Array }

export type DrawParams = { table: Table; rolls: number; rng: Rng; sure: boolean; amounts: Uint8Array }

export type SettleParams = { rng: Rng; table: Table; rolls: number; homeworld: boolean; amounts: Uint8Array }
