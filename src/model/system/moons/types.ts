import type { Parent } from "@/model/moon/types"
import type { Rng } from "@/shared/random/types"

export type Moons = {
	count: number
	body: Uint8Array
	kind: Uint8Array
	type: Uint8Array
	size: Int8Array
	diameter: Float64Array
	mass: Float64Array
	distance: Float64Array
	eccentricity: Float64Array
	inclination: Float64Array
	days: Float64Array
}

export type AddParams = {
	rng: Rng
	moons: Moons
	body: number
	parent: Parent
	count: number
	axis: number
	eccentricity: number
	hostMass: number
	luminosity: number
	age: number
	scorched: boolean
}

export type Reach = { innermost: number; stable: number; span: number; gap: number }

export type Candidate = { size: number; diameter: number; mass: number; range: number; rolled: number; nearest: number; radius: number }

export type Placed = Candidate & { at: number }

export type RollParams = AddParams & { reach: Reach }

export type PlaceParams = { candidates: Candidate[]; reach: Reach }

export type WriteParams = RollParams & { moon: Placed }
