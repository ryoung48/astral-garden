import type { Conditions } from "@/model/system/conditions/types"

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
