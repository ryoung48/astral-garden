import type { PlacementParams } from "@/model/galaxy/placement/types"

export type SampleParams = PlacementParams & { out: Float64Array }

export type Sampler = (params: SampleParams) => void

export type PolarParams = { out: Float64Array; r: number; theta: number }
