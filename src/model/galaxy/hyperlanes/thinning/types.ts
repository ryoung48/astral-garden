import type { Edges } from "@/model/galaxy/hyperlanes/types"
import type { Csr } from "@/shared/csr/types"
import type { Rng } from "@/shared/random/types"

export type ThinParams = {
	size: number
	edges: Edges
	candidates: Int32Array
	neighbors: Csr
	partitionOf: Int32Array
	homeCount: number
	rng: Rng
}

export type Graph = {
	ends: Int32Array
	neighbors: Csr
	alive: Uint8Array
	degree: Int32Array
	stamp: Int32Array
	near: Int32Array
	far: Int32Array
	spare: Int32Array
	round: number
}

export type EdgeParams = { graph: Graph; edge: number }

export type BridgeParams = ThinParams & { graph: Graph }

export type CrowdParams = BridgeParams & { remaining: Int32Array }

export type Thinned = { afterBridges: Int32Array; afterCrowds: Int32Array }

export type SetParams = EdgeParams & { alive: boolean }
