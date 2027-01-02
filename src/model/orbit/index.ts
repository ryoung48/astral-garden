import type { WarmthParams } from "@/model/orbit/types"

const AU_KM = 149_600_000
const EARTHS_PER_SUN = 332_949
const KELVIN_AT_ONE_AU = 279
const KELVIN_IN_DEEP_SPACE = 2.7
const ZONES = ["epistellar", "inner", "outer"] as const
const EPISTELLAR = 0
const INNER = 1
const OUTER = 2
const EPISTELLAR_KELVIN = 344.15
const OUTER_KELVIN = 232.15

const ECCENTRICITY_FROM = [0.01, 0.05, 0.15, 0.3, 0.6] as const

function kelvin({ luminosity, axis }: WarmthParams): number {
	return luminosity === 0 ? KELVIN_IN_DEEP_SPACE : KELVIN_AT_ONE_AU * Math.sqrt(Math.sqrt(luminosity) / axis)
}

function zone(params: WarmthParams): number {
	const warmth = kelvin(params)
	if (warmth > EPISTELLAR_KELVIN) return EPISTELLAR
	return warmth > OUTER_KELVIN ? INNER : OUTER
}

export const ORBIT = { ECCENTRICITY_FROM, AU_KM, EARTHS_PER_SUN, EPISTELLAR, OUTER, ZONES, kelvin, zone }
