import type { EccentricityParams, HeatedAxisParams, HillParams, MoonDaysParams, SpacingParams, WarmthParams, YearsParams } from "@/model/orbit/types"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"

const AXIS = Float64Array.of(0, 0.4, 0.7, 1, 1.6, 2.8, 5.2, 10, 20, 40, 77, 154, 308, 615, 1230, 2500, 4900, 9800, 19500, 39500, 78700)
const AU_KM = 149_600_000
const DAYS_PER_YEAR = 365.25
const MAX_NUMBER = AXIS.length - 1
const EARTHS_PER_SUN = 332_949
// Orbits often land exactly on a limit, so comparisons of orbit numbers leave room for rounding.
const ROUNDING = 0.00002
const MIN_HILL_SPACING = 7.5
const KELVIN_AT_ONE_AU = 279
const KELVIN_IN_DEEP_SPACE = 2.7
const ZONES = ["epistellar", "inner", "outer"] as const
const EPISTELLAR = 0
const INNER = 1
const OUTER = 2
const EPISTELLAR_KELVIN = 344.15
const OUTER_KELVIN = 232.15

const ECCENTRICITY_FROM = [0.01, 0.05, 0.15, 0.3, 0.6] as const

function axisOf(number: number): number {
	if (number <= 0) return 0
	if (number >= MAX_NUMBER) return AXIS[MAX_NUMBER]!
	const whole = Math.floor(number)
	return AXIS[whole]! + (AXIS[whole + 1]! - AXIS[whole]!) * (number - whole)
}

function numberOf(axis: number): number {
	if (axis <= 0) return 0
	if (axis >= AXIS[MAX_NUMBER]!) return MAX_NUMBER
	let whole = 0
	while (axis > AXIS[whole + 1]!) whole++
	return whole + (axis - AXIS[whole]!) / (AXIS[whole + 1]! - AXIS[whole]!)
}

function years({ axis, mass }: YearsParams): number {
	return Math.sqrt((axis * axis * axis) / mass)
}

function moonDays({ distance, mass }: MoonDaysParams): number {
	return years({ axis: distance / AU_KM, mass: mass / EARTHS_PER_SUN }) * DAYS_PER_YEAR
}

function hillRadius({ axis, mass, hostMass }: HillParams): number {
	return axis * AU_KM * Math.cbrt(mass / (3 * hostMass * EARTHS_PER_SUN))
}

function kelvin({ luminosity, axis }: WarmthParams): number {
	return luminosity === 0 ? KELVIN_IN_DEEP_SPACE : KELVIN_AT_ONE_AU * Math.sqrt(Math.sqrt(luminosity) / axis)
}

function zone(params: WarmthParams): number {
	const warmth = kelvin(params)
	if (warmth > EPISTELLAR_KELVIN) return EPISTELLAR
	return warmth > OUTER_KELVIN ? INNER : OUTER
}

function heatedAxis({ luminosity, kelvin: wanted }: HeatedAxisParams): number {
	return Math.sqrt(luminosity) * (KELVIN_AT_ONE_AU / wanted) ** 2
}

function habitableAxis(luminosity: number): number {
	return Math.sqrt(luminosity)
}

function nextClearAxis({ axis, innerMass, outerMass, hostMass }: SpacingParams): number {
	const half = (MIN_HILL_SPACING / 2) * Math.cbrt((innerMass + outerMass) / (3 * hostMass * EARTHS_PER_SUN))
	return half >= 1 ? Number.POSITIVE_INFINITY : (axis * (1 + half)) / (1 - half)
}

function eccentricity({ rng, modifier }: EccentricityParams): number {
	const roll = DICE.two(rng) + modifier
	if (roll <= 5) return 0
	if (roll <= 7) return rng.uniform({ min: 0.01, max: 0.03 })
	if (roll <= 9) return rng.uniform({ min: 0.04, max: 0.09 })
	if (roll <= 10) return rng.uniform({ min: 0.1, max: 0.35 })
	if (roll <= 11) return rng.uniform({ min: 0.15, max: 0.65 })
	return rng.uniform({ min: 0.4, max: 0.9 })
}

function inclination(rng: Rng): number {
	const roll = DICE.two(rng)
	if (roll <= 6) return DICE.one(rng) / 2
	if (roll === 7) return DICE.one(rng)
	if (roll === 8) return DICE.two(rng)
	if (roll === 9) return DICE.two(rng) * 3 + DICE.one(rng)
	if (roll === 10) return (DICE.one(rng) + 1) * 5 + DICE.one(rng)
	if (roll === 11) return DICE.roll({ rng, count: 3, sides: 6 }) * 5 - DICE.one(rng)
	return 180 - inclination(rng)
}

function tilt(rng: Rng): number {
	const roll = DICE.two(rng)
	if (roll <= 4) return rng.uniform({ min: 0.01, max: 0.1 })
	if (roll <= 5) return rng.uniform({ min: 0.2, max: 1.2 })
	if (roll <= 6) return rng.uniform({ min: 1, max: 6 })
	if (roll <= 7) return rng.uniform({ min: 7, max: 12 })
	if (roll <= 9) return rng.uniform({ min: 10, max: 35 })
	const extreme = DICE.one(rng)
	if (extreme <= 2) return rng.uniform({ min: 20, max: 70 })
	if (extreme <= 4) return rng.uniform({ min: 40, max: 90 })
	if (extreme <= 5) return rng.uniform({ min: 91, max: 126 })
	return rng.uniform({ min: 144, max: 180 })
}

export const ORBIT = {
	ROUNDING,
	ECCENTRICITY_FROM,
	AU_KM,
	EARTHS_PER_SUN,
	MAX_NUMBER,
	EPISTELLAR,
	INNER,
	OUTER,
	ZONES,
	axisOf,
	numberOf,
	years,
	moonDays,
	hillRadius,
	kelvin,
	zone,
	heatedAxis,
	habitableAxis,
	nextClearAxis,
	eccentricity,
	inclination,
	tilt,
}
