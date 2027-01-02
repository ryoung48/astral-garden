import type { WarmthParams } from "@/model/orbit/types"

const AXIS = Float64Array.of(0, 0.4, 0.7, 1, 1.6, 2.8, 5.2, 10, 20, 40, 77, 154, 308, 615, 1230, 2500, 4900, 9800, 19500, 39500, 78700)
const AU_KM = 149_600_000
const MAX_NUMBER = AXIS.length - 1
const EARTHS_PER_SUN = 332_949
const KELVIN_AT_ONE_AU = 279
const KELVIN_IN_DEEP_SPACE = 2.7
const ZONES = ["epistellar", "inner", "outer"] as const
const EPISTELLAR = 0
const INNER = 1
const OUTER = 2
const EPISTELLAR_KELVIN = 344.15
const OUTER_KELVIN = 232.15

function numberOf(axis: number): number {
	if (axis <= 0) return 0
	if (axis >= AXIS[MAX_NUMBER]!) return MAX_NUMBER
	let whole = 0
	while (axis > AXIS[whole + 1]!) whole++
	return whole + (axis - AXIS[whole]!) / (AXIS[whole + 1]! - AXIS[whole]!)
}

function kelvin({ luminosity, axis }: WarmthParams): number {
	return luminosity === 0 ? KELVIN_IN_DEEP_SPACE : KELVIN_AT_ONE_AU * Math.sqrt(Math.sqrt(luminosity) / axis)
}

function zone(params: WarmthParams): number {
	const warmth = kelvin(params)
	if (warmth > EPISTELLAR_KELVIN) return EPISTELLAR
	return warmth > OUTER_KELVIN ? INNER : OUTER
}

export const ORBIT = { AU_KM, EARTHS_PER_SUN, EPISTELLAR, OUTER, ZONES, numberOf, kelvin, zone }
