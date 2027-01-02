import { ATMOSPHERE } from "@/model/atmosphere"
import type { BlanketParams, BoilingParams } from "@/model/climate/types"

const BOILING_AWAY = 1000
const FREEZING = Float64Array.of(273.15, 273.15, 195.4, 90.7, 273.15, 273.15)
const BOILING = Float64Array.of(373.15, 373.15, 239.8, 111.7, 373.15, 373.15)
const BOILING_SHIFT = Float64Array.of(2.045e-4, 2.045e-4, 3.561e-4, 1.015e-3, 2.045e-4, 2.045e-4)
const CRITICAL = Float64Array.of(647.1, 647.1, 405.4, 190.6, 647.1, 647.1)
const BLANKET = { base: 1.47, pressure: 0.26, gravity: -0.12 }

// Fitted to published models of dark worlds under hydrogen air, as the surface temperature over the temperature of the heat leaking out.
function blanket({ air, pressure, gravity }: BlanketParams): number {
	if (air !== ATMOSPHERE.GAS) return 1
	return Math.max(1, BLANKET.base * pressure ** BLANKET.pressure * gravity ** BLANKET.gravity)
}

function boiling({ chemistry, pressure }: BoilingParams): number {
	const inverse = 1 / BOILING[chemistry]! - BOILING_SHIFT[chemistry]! * Math.log(pressure)
	const boils = inverse > 0 ? 1 / inverse : Number.POSITIVE_INFINITY
	return Math.max(FREEZING[chemistry]!, Math.min(CRITICAL[chemistry]!, boils))
}

export const CLIMATE = { BOILING, BOILING_SHIFT, CRITICAL, BOILING_AWAY, FREEZING, boiling, blanket }
