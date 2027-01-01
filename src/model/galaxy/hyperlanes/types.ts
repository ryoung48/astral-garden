import type { GalaxyRef, Positions } from "@/model/galaxy/types"
import type { Csr } from "@/shared/csr/types"
import type { Rng } from "@/shared/random/types"

export type HyperlaneParams = GalaxyRef & { points: Positions; homes: Int32Array; rng: Rng }

export type Edges = { ends: Int32Array; length: Float64Array }

export type HyperlaneGraph = {
	laneCount: number
	lanes: Int32Array
	laneAdjOffset: Int32Array
	laneAdjList: Int32Array
	partitionOf: Int32Array
	laneTally: Uint32Array
}

export type ConnectParams = { systemCount: number; edges: Edges; kept: Int32Array; all: Int32Array }

export type OpenHomesParams = { systemCount: number; edges: Edges; lanes: Int32Array; neighbors: Csr; homes: Int32Array }

export type CrampedParams = { size: number; partitionOf: Int32Array; homes: Int32Array }

export type CrossingParams = { points: Positions; ends: Int32Array; edge: number; radius: number }
