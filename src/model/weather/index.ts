import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import { PASTA } from "@/model/pasta"
import type { Month, Place, PlaceParams, Sample, WarmthParams, Weather, WeatherParams, Zone } from "@/model/weather/types"

const MONTHS = 12
const BANDS = 24
const DEGREE = Math.PI / 180
const KELVIN = 273.15
const SUNLIGHT_WATTS = 1361
const THROUGH_AIR = 0.75
const SPREADING_BAR = 9
const LOCKED_SPREADING_BAR = 0.4
const LAND_SWINGS = Float64Array.of(0.15, 0.25, 0.4, 0.5)
const LAND_RAIN = Float64Array.of(1.5, 1, 0.6, 0.25)
const SEA_SWING = 0.08
const EARTH_WATER = 0.7
const WETTEST = 1.2
const HADLEY_DEGREES = 30
const HOURS_PER_DAY = 24
const WARM_RAIN = 0.05
const MONTH_DAYS = 30
const WATTS_PER_MM = 28.9
const NO_LAND = 0.99
const NO_SEA = 0.01

const bell = (offset: number) => Math.exp(-offset * offset)
const mean = (values: Float64Array) => values.reduce((total, value) => total + value, 0) / values.length

function _months({ rng, eccentricity, tilt }: WeatherParams): Month[] {
	const turn = rng.uniform({ min: 0, max: 2 * Math.PI })
	return Array.from({ length: MONTHS }, (_, month) => {
		const even = (month / MONTHS) * 2 * Math.PI
		const angle = even + 2 * eccentricity * Math.sin(even) + 1.25 * eccentricity ** 2 * Math.sin(2 * even)
		const distance = (1 - eccentricity ** 2) / (1 + eccentricity * Math.cos(angle))
		return { sunlight: 1 / distance ** 2, declination: Math.asin(Math.sin(tilt * DEGREE) * Math.sin(angle + turn)) }
	})
}

function _daylight({ latitude, declination }: { latitude: number; declination: number }): number {
	const reach = Math.acos(Math.max(-1, Math.min(1, -Math.tan(latitude) * Math.tan(declination))))
	return (4 / Math.PI) * (reach * Math.sin(latitude) * Math.sin(declination) + Math.cos(latitude) * Math.cos(declination) * Math.sin(reach))
}

function _place({ world, months, height }: PlaceParams): Place {
	const { facesStar, day, water } = world
	const latitude = Math.asin(height)
	const wet = Math.min(WETTEST, Math.sqrt(water / EARTH_WATER))
	const light = Float64Array.from(
		months,
		({ sunlight, declination }) => sunlight * (facesStar ? 4 * Math.max(0, height) : _daylight({ latitude, declination })),
	)
	const belt = Math.min(90, HADLEY_DEGREES * Math.sqrt(day / HOURS_PER_DAY)) * DEGREE
	const rain = Float64Array.from(months, ({ declination }) => {
		if (facesStar) return wet * (10 + 110 * bell((Math.PI / 2 - latitude) / (HADLEY_DEGREES * DEGREE)))
		const reach = Math.abs(latitude - declination / 2) / belt
		return wet * (12 + 100 * bell(reach / 0.45) + 60 * bell((reach - 1.6) / 0.5))
	})
	return { light, rain, average: mean(light) }
}

function _warmth({ world, place: { light, average }, swing }: WarmthParams): Float64Array {
	const { kelvin, pressure, years, facesStar } = world
	const spread = pressure / (pressure + (facesStar ? LOCKED_SPREADING_BAR : SPREADING_BAR))
	const response = Math.min(1, swing * Math.min(2, (2 * years) / (1 + years)) * Math.min(2, 2 / (1 + pressure)))
	return light.map((value) => kelvin * Math.sqrt(Math.sqrt(Math.max(0.005, spread + (1 - spread) * (average + response * (value - average))))))
}

function _demand({ celsius, watts }: { celsius: number; watts: number }): number {
	const vapour = 0.611 * Math.exp((17.27 * celsius) / (celsius + 237.3))
	const thirst = celsius > -60 ? (29.8 * 12 * vapour) / (celsius + KELVIN) : 0
	return MONTH_DAYS * Math.min(thirst, watts / WATTS_PER_MM)
}

function _zones(samples: Sample[]): Zone[] {
	const whole = samples.reduce((total, { weight }) => total + weight, 0)
	const zones = new Map<number, Zone>()
	for (const { zone, weight, coldest, hottest } of samples) {
		const found = zones.get(zone) ?? { zone, share: 0, coldest: Number.POSITIVE_INFINITY, hottest: Number.NEGATIVE_INFINITY }
		found.share += weight / whole
		found.coldest = Math.min(found.coldest, coldest)
		found.hottest = Math.max(found.hottest, hottest)
		zones.set(zone, found)
	}
	return [...zones.values()].sort((a, b) => b.share - a.share)
}

function survey(world: WeatherParams): Weather {
	const { water, pressure, chemistry, sunlight, years } = world
	const months = _months(world)
	const places = Array.from({ length: BANDS }, (_, band) => _place({ world, months, height: (2 * band + 1) / BANDS - 1 }))
	const grounds = places.map((place) => Array.from(LAND_SWINGS, (swing) => _warmth({ world, place, swing })))
	const seas = places.map((place) => _warmth({ world, place, swing: SEA_SWING }))
	const average =
		places.reduce((total, _, band) => {
			const ground = grounds[band]!.reduce((found, year) => found + mean(year), 0) / LAND_SWINGS.length
			return total + ground * (1 - water) + mean(seas[band]!) * water
		}, 0) / BANDS
	const settled = (year: Float64Array) => year.map((value) => value + world.kelvin - average)
	const boils = CLIMATE.boiling({ chemistry: MAKEUP.WATER, pressure }) - KELVIN
	const watts = (SUNLIGHT_WATTS / 4) * sunlight * THROUGH_AIR
	const season = (year: Float64Array) => ({ weight: 1, coldest: Math.min(...year), hottest: Math.max(...year) })

	const land = places.flatMap(({ light, rain }, band) =>
		grounds[band]!.map((ground, distance) => {
			const year = settled(ground)
			const celsius = year.map((value) => value - KELVIN)
			const bright = light.map((value) => value * watts)
			const falls = rain.map((value, month) => value * LAND_RAIN[distance]! * Math.max(0.05, Math.min(2, Math.exp(WARM_RAIN * (celsius[month]! - 15)))))
			const demand = celsius.map((value, month) => _demand({ celsius: value, watts: bright[month]! }))
			return { zone: PASTA.classifyLand({ celsius, rain: falls, demand, light: bright, length: years, boils }), ...season(year) }
		}),
	)
	const sea = places.map(({ light }, band) => {
		const year = settled(seas[band]!)
		const celsius = year.map((value) => value - CLIMATE.FREEZING[chemistry]!)
		return { zone: PASTA.classifySea({ celsius, light: light.map((value) => value * watts), length: years }), ...season(year) }
	})
	return { land: water > NO_LAND ? [] : _zones(land), sea: water < NO_SEA ? [] : _zones(sea) }
}

export const WEATHER = { survey }
