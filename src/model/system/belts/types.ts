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

export type BeltRef = { belts: Belts; belt: number }
