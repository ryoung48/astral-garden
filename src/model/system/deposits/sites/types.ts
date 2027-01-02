import type { Resource } from "@/model/system/deposits/catalog/types"
import type { SITES } from "@/model/system/deposits/sites"

export type Site = keyof typeof SITES

export type Vein = [amount: number, weight: number]

export type Veins = Partial<Record<Resource, Vein[]>>

export type Table = { nothing: number; total: number; resources: Uint8Array; amounts: Uint8Array; weights: Float64Array }

export type TableParams = { nothing?: number; veins: Veins }

export type ScaleParams = { veins: Vein[]; by: number | number[] }
