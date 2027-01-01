import type { GalaxyRef, Positions } from "@/model/galaxy/types"
import type { Rng } from "@/shared/random/types"

export type PlacementParams = GalaxyRef & { rng: Rng }

export type FillParams = PlacementParams & { points: Positions; placed: number; accepts: (candidate: Candidate) => boolean }

export type Candidate = { x: number; y: number; count: number }

export type RelaxParams = GalaxyRef & { points: Positions }

export type StragglerParams = PlacementParams & { points: Positions }

export type InsideParams = GalaxyRef & { x: number; y: number }

export type CentroidParams = { polygon: ArrayLike<ArrayLike<number>>; out: Float64Array }

export type RingPointsParams = { flat: Float64Array; start: number; radius: number }

export type ComponentParams = { points: Positions; linkDistance: number }
