import type { Sunlight } from "@/model/climate/types"
import type { Moon, Parent } from "@/model/moon/types"
import type { Conditions } from "@/model/system/conditions/types"
import type { Rng } from "@/shared/random/types"

export type Moons = Conditions & {
	count: number
	body: Uint16Array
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
	climates: Rng
	moons: Moons
	body: number
	parent: Parent
	count: number
	axis: number
	eccentricity: number
	sun: Sunlight
	scorched: boolean
}

export type Reach = { innermost: number; stable: number; span: number; gap: number }

export type Candidate = Moon & { range: number; rolled: number; nearest: number; radius: number; at: number }

export type RollParams = AddParams & { reach: Reach; luminosity: number; age: number; largest: number }

export type PlaceParams = { candidates: Candidate[]; reach: Reach }
