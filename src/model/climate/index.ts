import { ATMOSPHERE } from "@/model/atmosphere"
import { MAKEUP } from "@/model/climate/makeup"
import type {
	AlbedoParams,
	BlanketParams,
	BoilingParams,
	Climate,
	FormParams,
	GreenhouseParams,
	Seas,
	SeasParams,
	WarmParams,
	Warmth,
} from "@/model/climate/types"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { YOUTH } from "@/model/youth"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"

const PARCHING = 353.15
const DRYING = 303.15
const BOILING_AWAY = 1000
const MAGMA = 1500
const FREEZING = Float64Array.of(273.15, 273.15, 195.4, 90.7, 273.15, 273.15)
const BOILING = Float64Array.of(373.15, 373.15, 239.8, 111.7, 373.15, 373.15)
const BOILING_SHIFT = Float64Array.of(2.045e-4, 2.045e-4, 3.561e-4, 1.015e-3, 2.045e-4, 2.045e-4)
const CRITICAL = Float64Array.of(647.1, 647.1, 405.4, 190.6, 647.1, 647.1)
const BLANKET = { base: 1.47, pressure: 0.26, gravity: -0.12 }
const SLOWEST_DAY = 2500
const SHORT_YEAR = 0.1
const LONG_YEAR = 2
const DEGREE = Math.PI / 180

function _remaining({ liquid, warmth }: { liquid: number; warmth: number }): number {
	if (liquid >= MAKEUP.FULL) return liquid
	return Math.max(0, liquid - (warmth > PARCHING ? 6 : warmth > DRYING ? 2 : 0))
}

function _water({ rng, liquid }: { rng: Rng; liquid: number }): number {
	if (liquid > MAKEUP.FULL) return liquid === MAKEUP.DEEP ? 1 : 0
	return rng.uniform({ min: Math.max(0, liquid / 10 - 0.05), max: Math.min(1, liquid / 10 + 0.05) })
}

function _albedo({ rng, crust, liquid, atmosphere: { air, thickness } }: AlbedoParams): number {
	const ground = DICE.two(rng)
	const sky = DICE.two(rng)
	let albedo = crust === MAKEUP.GAS ? 0.05 * ground + 0.05 : crust === MAKEUP.ICE ? (ground - 3) * 0.05 + 0.2 : (ground - 2) * 0.02 + 0.04
	if (air <= ATMOSPHERE.TRACE || thickness === ATMOSPHERE.VERY_THIN) albedo += (sky - 3) * 0.01
	else if (thickness === ATMOSPHERE.VERY_DENSE) albedo += sky * 0.03
	else albedo += air === ATMOSPHERE.BREATHABLE ? sky * 0.01 : (sky - 2) * 0.05
	if (liquid >= 6) albedo += (DICE.two(rng) - 4) * 0.03
	else if (liquid >= 2) albedo += (DICE.two(rng) - 2) * 0.02
	return Math.max(0.02, Math.min(0.98, albedo))
}

function _greenhouse({ rng, kind, atmosphere: { air, thickness, pressure } }: GreenhouseParams): number {
	if (kind === PLANET.JOVIAN) return rng.uniform({ min: 1.5, max: 2 })
	const blanket = Math.sqrt(pressure) / 2
	if (air < ATMOSPHERE.TRACE) return blanket
	if (air === ATMOSPHERE.EXOTIC || thickness === ATMOSPHERE.UNUSUAL) return blanket * Math.max(DICE.one(rng) - 1, 0.5)
	if (air <= ATMOSPHERE.BREATHABLE) return blanket + DICE.roll({ rng, count: 3, sides: 6 }) * 0.01
	const die = DICE.one(rng)
	return blanket * (die <= 5 ? die : DICE.roll({ rng, count: 3, sides: 6 }))
}

function form({ rng, sun, axis, type, kind, size, material, diameter, mass, home, envelope, chlorinated }: FormParams): Climate {
	const place = { luminosity: sun.luminosity, axis }
	const warmth = ORBIT.kelvin(place)
	const makeup = MAKEUP.roll({ rng, type, size, zone: ORBIT.zone(place), spectral: sun.spectral, home, chlorinated })
	const liquid = _remaining({ liquid: makeup.liquid, warmth })
	const reborn = YOUTH.isYoung(sun) && kind !== PLANET.JOVIAN
	const setting = {
		rng,
		code: reborn ? ATMOSPHERE.youthCode({ rng, size, protostar: sun.protostar }) : makeup.code,
		type,
		size,
		gravity: PLANET.gravity({ mass, diameter }),
		liquid,
		warmth,
		age: sun.age,
		irradiated: sun.irradiated,
	}
	const rolled = ATMOSPHERE.roll(setting)
	const starved = material === PLANET.CARBON && rolled.air === ATMOSPHERE.BREATHABLE
	const atmosphere = envelope ?? (starved ? ATMOSPHERE.roll({ ...setting, code: ATMOSPHERE.CODES.EXOTIC }) : rolled)
	return {
		...atmosphere,
		chemistry: makeup.chemistry,
		liquid,
		water: _water({ rng, liquid }),
		albedo: _albedo({ rng, crust: makeup.crust, liquid, atmosphere }),
		greenhouse: _greenhouse({ rng, kind, atmosphere }),
	}
}

function _fourth(value: number): number {
	const squared = value * value
	return squared * squared
}

function _seasons({ tilt, years }: Pick<WarmParams, "tilt" | "years">): number {
	const lean = Math.sin(Math.min(tilt, 180 - tilt) * DEGREE)
	if (years < SHORT_YEAR) return lean / 2
	return Math.min(1, years > LONG_YEAR ? lean + Math.min(0.25, years / 100) : lean)
}

function swing(params: Pick<WarmParams, "tilt" | "years" | "day" | "facesStar" | "liquid" | "pressure">): number {
	const { day, facesStar, liquid, pressure } = params
	const nights = facesStar || day >= SLOWEST_DAY ? 1 : Math.sqrt(day) / 50
	const land = (MAKEUP.FULL - Math.min(MAKEUP.FULL, liquid)) / 20
	return Math.min(0.99, Math.min(1, _seasons(params) + nights + land) / (1 + pressure))
}

// Fitted to published models of dark worlds under hydrogen air, as the surface temperature over the temperature of the heat leaking out.
function blanket({ air, pressure, gravity }: BlanketParams): number {
	if (air !== ATMOSPHERE.GAS) return 1
	return Math.max(1, BLANKET.base * pressure ** BLANKET.pressure * gravity ** BLANKET.gravity)
}

function _surface({ luminosity, albedo, greenhouse, heat, molten }: WarmParams, { share, axis }: { share: number; axis: number }): number {
	const kept = luminosity * (1 - albedo) * (1 + greenhouse)
	const surface = Math.sqrt(Math.sqrt(_fourth(ORBIT.kelvin({ luminosity: kept * share, axis })) + _fourth(heat)))
	return molten ? Math.max(MAGMA, surface) : surface
}

function warm(params: WarmParams): Warmth {
	const { axis, eccentricity } = params
	const change = swing(params)
	return {
		kelvin: _surface(params, { share: 1, axis }),
		hottest: _surface(params, { share: 1 + change, axis: axis * (1 - eccentricity) }),
		coldest: _surface(params, { share: 1 - change, axis: axis * (1 + eccentricity) }),
	}
}

function boiling({ chemistry, pressure }: BoilingParams): number {
	const inverse = 1 / BOILING[chemistry]! - BOILING_SHIFT[chemistry]! * Math.log(pressure)
	const boils = inverse > 0 ? 1 / inverse : Number.POSITIVE_INFINITY
	return Math.max(FREEZING[chemistry]!, Math.min(CRITICAL[chemistry]!, boils))
}

function seas({ chemistry, liquid, water, pressure, kelvin }: SeasParams): Seas {
	if (liquid > MAKEUP.DEEP) return { chemistry, liquid, water }
	const warmer = chemistry === MAKEUP.METHANE ? [MAKEUP.AMMONIA, MAKEUP.WATER] : chemistry === MAKEUP.AMMONIA ? [MAKEUP.WATER] : []
	const lasting = [chemistry, ...warmer].find((other) => kelvin <= boiling({ chemistry: other, pressure }))
	return lasting === undefined ? { chemistry, liquid: 0, water: 0 } : { chemistry: lasting, liquid, water }
}

export const CLIMATE = { BOILING_AWAY, FREEZING, BOILING, boiling, seas, form, swing, blanket, warm }
