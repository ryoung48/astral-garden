import type { Rng } from "@/shared/random/types"

export type Stars = {
	count: number
	parent: Int8Array
	role: Uint8Array
	spectral: Uint8Array
	luminosityClass: Uint8Array
	subtype: Uint8Array
	mass: Float64Array
	diameter: Float64Array
	temperature: Float64Array
	luminosity: Float64Array
	age: Float64Array
	cleared: Float64Array
	axis: Float64Array
	eccentricity: Float64Array
	inclination: Float64Array
	years: Float64Array
}

export type StarRef = { stars: Stars; star: number }

export type RollParams = StarRef & { rng: Rng; sunlike: boolean }

export type PairRef = { stars: Stars; a: number; b: number }
