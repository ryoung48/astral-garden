import type { CrustedParams, HeatParams } from "@/model/geology/types"

const MILLION_YEARS = 1000
const SMALLEST_MOLTEN = 2
const FASTEST_CRUST = 2
// Many worlds sit at exactly 1 or 0.5, so the limits leave room for rounding.
const HEAVY_DENSITY = 1.00001
const LIGHT_DENSITY = 0.49999

function heat({ size, age, density, moonSizes, isMoon }: HeatParams): number {
	const stress = size - age + (isMoon ? 1 : 0) + (density > HEAVY_DENSITY ? 2 : density < LIGHT_DENSITY ? -1 : 0) + moonSizes
	return stress < 1 ? 0 : Math.floor(stress) ** 2
}

function crusted({ size, age }: CrustedParams): number {
	return size < SMALLEST_MOLTEN ? Number.POSITIVE_INFINITY : (age * MILLION_YEARS) / ((size - SMALLEST_MOLTEN) ** 2 + FASTEST_CRUST)
}

export const GEOLOGY = { HEAVY_DENSITY, LIGHT_DENSITY, heat, crusted }
