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

export type TolerableParams = Pick<GasParams, "hazards"> & { gas: number }

export type DangerParams = Pick<GasParams, "air" | "pressure"> & { shares: Float64Array }

export type Dangers = { toxic: number[]; flammable: number[] }

export type HazardParams = Dangers & Pick<GasParams, "air" | "hazards">

export type Recipe = { weights: Float64Array; oxygen: number }

export type UnfrozenParams = { bars: Float64Array; kelvin: number }

export type RareParams = { world: GasParams; weights: Float64Array; vary: (weight: number) => number }
