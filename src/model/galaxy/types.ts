import type { HyperlaneGraph } from "@/model/galaxy/hyperlanes/types"
import type { ShapeId } from "@/model/galaxy/shapes/types"
import type { SizeId } from "@/model/galaxy/sizes/types"

export type GalaxyRef = { shape: number; size: number }

export type Positions = { x: Float64Array; y: Float64Array }

export type GenerateParams = { seed: string; shape: ShapeId; size: SizeId }

export type Galaxy = {
	systemCount: number
	radius: number
	positions: Float32Array
	laneCount: number
	lanes: Int32Array
	laneAdjOffset: Int32Array
	laneAdjList: Int32Array
	partitionOf: Int32Array
	homes: Int32Array
	laneTally: Uint32Array
}

export type AssembleParams = { shape: number; size: number; points: Positions; homes: Int32Array; graph: HyperlaneGraph }
