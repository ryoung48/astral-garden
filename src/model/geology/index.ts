import type { CrustedParams, HeatParams } from "@/model/geology/types"

const MILLION_YEARS = 1000
const SMALLEST_MOLTEN = 2
const FASTEST_CRUST = 2

function heat({ size, age, density, moonSizes, isMoon }: HeatParams): number {
	const stress = size - age + (isMoon ? 1 : 0) + (density > 1 ? 2 : density < 0.5 ? -1 : 0) + moonSizes
	return stress < 1 ? 0 : Math.floor(stress) ** 2
}

function crusted({ size, age }: CrustedParams): number {
	return size < SMALLEST_MOLTEN ? Number.POSITIVE_INFINITY : (age * MILLION_YEARS) / ((size - SMALLEST_MOLTEN) ** 2 + FASTEST_CRUST)
}

export const GEOLOGY = { heat, crusted }
