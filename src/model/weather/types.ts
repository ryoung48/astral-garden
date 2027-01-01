import type { Rng } from "@/shared/random/types"

export type WeatherParams = {
	rng: Rng
	kelvin: number
	sunlight: number
	eccentricity: number
	years: number
	tilt: number
	day: number
	facesStar: boolean
	pressure: number
	water: number
	chemistry: number
}

export type Month = { sunlight: number; declination: number }

export type PlaceParams = { world: WeatherParams; months: Month[]; height: number }

export type Place = { light: Float64Array; rain: Float64Array; average: number }

export type WarmthParams = { world: WeatherParams; place: Place; swing: number }

export type Zone = { zone: number; share: number; coldest: number; hottest: number }

export type Weather = { land: Zone[]; sea: Zone[] }

export type Sample = { zone: number; weight: number; coldest: number; hottest: number }
