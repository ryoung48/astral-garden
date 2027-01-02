import type { Stars } from "@/model/star/types"
import type { Regions } from "@/model/system/regions/types"
import type { Rng } from "@/shared/random/types"

export type Worlds = { giants: Int32Array; belts: Int32Array; rocky: Int32Array }

export type Counts = { giants: number; belts: number; rocky: number }

export type CountsParams = { rng: Rng; stars: Stars }

export type SpreadParams = { total: number; widths: Float64Array }

export type WorldsParams = CountsParams & { regions: Regions }
