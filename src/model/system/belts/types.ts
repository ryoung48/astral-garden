import type { RegionRef } from "@/model/system/regions/types"
import type { Rng } from "@/shared/random/types"

export type Belts = {
	count: number
	body: Uint16Array
	inner: Float64Array
	outer: Float64Array
	metal: Uint8Array
	stone: Uint8Array
	carbon: Uint8Array
	ice: Uint8Array
	bulk: Uint8Array
	richness: Uint8Array
}

export type BeltParams = RegionRef & {
	rng: Rng
	belts: Belts
	body: number
	axis: number
	spread: number
	age: number
	besideGiant: boolean
	outermost: boolean
	vast: boolean
}

export type ShareParams = { rng: Rng; base: Uint8Array; die: Float64Array; row: number }

export type BeltRef = { belts: Belts; belt: number }

export type RollParams = BeltRef & { rng: Rng }
