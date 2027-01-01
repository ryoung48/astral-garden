import type { Stars } from "@/model/star/types"

export type Regions = {
	count: number
	paired: boolean
	center: Int8Array
	host: Uint8Array
	innermost: Float64Array
	outermost: Float64Array
	mass: Float64Array
	luminosity: Float64Array
	inclination: Float64Array
}

export type RegionRef = { regions: Regions; region: number }

export type Region = { center: number; innermost: number; outermost: number; mass: number; luminosity: number; inclination: number }

export type PerturberParams = { stars: Stars; star: number; other: number; gap: number; eccentricity: number }

export type Bands = { from: Float64Array; to: Float64Array }
