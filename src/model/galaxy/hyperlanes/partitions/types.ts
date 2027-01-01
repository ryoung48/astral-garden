import type { Csr } from "@/shared/csr/types"
import type { Rng } from "@/shared/random/types"

export type PartitionParams = { size: number; homes: Int32Array; neighbors: Csr; rng: Rng }

export type Frontier = {
	value: Int32Array
	previous: Int32Array
	next: Int32Array
	head: Int32Array
	tail: Int32Array
	used: number
}

export type PushParams = { frontier: Frontier; partition: number; system: number }

export type PopParams = { frontier: Frontier; partition: number; oldest: boolean }

export type GrowParams = {
	frontier: Frontier
	partition: number
	oldest: boolean
	neighbors: Csr
	partitionOf: Int32Array
}
