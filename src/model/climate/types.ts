import type { Atmosphere } from "@/model/atmosphere/types"
import type { Makeup } from "@/model/climate/makeup/types"
import type { Rng } from "@/shared/random/types"

export type Climate = Atmosphere & { chemistry: number; liquid: number; water: number; albedo: number; greenhouse: number }

export type Sunlight = {
	luminosity: number
	mass: number
	age: number
	spectral: number
	protostar: boolean
	primordial: boolean
	irradiated: boolean
}

export type FormParams = {
	rng: Rng
	sun: Sunlight
	axis: number
	type: number
	kind: number
	size: number
	material: number
	diameter: number
	mass: number
	home?: boolean
	chlorinated?: boolean
	envelope?: Atmosphere | undefined
}

export type AlbedoParams = { rng: Rng; crust: Makeup["crust"]; liquid: number; atmosphere: Atmosphere }

export type GreenhouseParams = { rng: Rng; kind: number; atmosphere: Atmosphere }

export type WarmParams = {
	luminosity: number
	axis: number
	eccentricity: number
	years: number
	tilt: number
	day: number
	facesStar: boolean
	molten: boolean
	heat: number
	albedo: number
	greenhouse: number
	liquid: number
	pressure: number
}

export type BlanketParams = { air: number; pressure: number; gravity: number }

export type Seas = { chemistry: number; liquid: number; water: number }

export type BoilingParams = { chemistry: number; pressure: number }

export type SeasParams = Seas & { pressure: number; kelvin: number }

export type Warmth = { kelvin: number; hottest: number; coldest: number }
