export type Range = { min: number; max: number }

export type Rng = {
	random: () => number
	uniform: (range: Range) => number
	randint: (range: Range) => number
	weighted: (weights: Float64Array) => number
	choice: (values: Int32Array) => number
	shuffle: (values: Int32Array) => Int32Array
}
