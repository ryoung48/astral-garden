import type { Atmosphere } from "@/model/atmosphere/types"
import type { Climate, Sunlight, WarmParams, Warmth } from "@/model/climate/types"
import type { Stars } from "@/model/star/types"
import type { Bodies } from "@/model/system/bodies/types"
import type { Moons } from "@/model/system/moons/types"
import type { RegionRef } from "@/model/system/regions/types"
import type { Spin } from "@/model/tides/types"
import type { Rng } from "@/shared/random/types"

export type Conditions = {
	material: Uint8Array
	tilt: Float32Array
	day: Float32Array
	lock: Uint8Array
	pull: Int8Array
	air: Uint8Array
	thickness: Uint8Array
	oddity: Uint8Array
	hazards: Uint8Array
	pressure: Float32Array
	chemistry: Uint8Array
	liquid: Uint8Array
	water: Float32Array
	albedo: Float32Array
	greenhouse: Float32Array
	heat: Float32Array
	surge: Float32Array
	kelvin: Float32Array
	hottest: Float32Array
	coldest: Float32Array
	life: Uint8Array
	luck: Uint8Array
	ecology: Uint8Array
}

export type SunlightParams = RegionRef & { stars: Stars }

export type ClimateParams = { worlds: Conditions; row: number; climate: Climate }

export type WriteParams = ClimateParams & { spin: Spin; heat: number }

export type Frost = { place: Omit<WarmParams, "molten">; warmth: Warmth }

export type FreezeParams = Pick<SettleParams, "worlds" | "row" | "sun"> & Frost

export type SettleParams = {
	worlds: Conditions & { kind: Uint8Array; type: Uint8Array; size: Int8Array; mass: Float64Array; diameter: Float64Array }
	row: number
	sun: Sunlight
	axis: number
	eccentricity: number
	years: number
	rng: Rng
	scorched: boolean
	glow?: number
}

export type TwinOfParams = { bodies: Bodies; moons: Moons; body: number; firstMoon: number }

export type PlanetParams = {
	rng: Rng
	sun: Sunlight
	bodies: Bodies
	moons: Moons
	body: number
	firstMoon: number
	scorched: boolean
	home?: boolean
	envelope?: Atmosphere | undefined
}

export type BlanketOfParams = { worlds: Pick<Conditions, "air" | "pressure"> & Pick<Bodies, "kind" | "mass" | "diameter">; row: number; luminosity: number }

export type SeismicOfParams = { worlds: Pick<Conditions, "heat" | "surge">; row: number }
