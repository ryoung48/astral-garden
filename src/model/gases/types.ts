export type GasParams = {
	type: number
	material: number
	diameter: number
	mass: number
	air: number
	thickness: number
	oddity: number
	hazards: number
	pressure: number
	greenhouse: number
	chemistry: number
	liquid: number
	water: number
	kelvin: number
	warmth: number
	life: number
	age: number
}

export type HoldParams = Pick<GasParams, "diameter" | "mass" | "warmth"> & { gas: number }

export type VapourParams = { gas: number; kelvin: number }

export type LimitParams = { weights: Float64Array; limits: Float64Array }
