import type { Conditions } from "@/model/system/conditions/types"

export type Bodies = Conditions & {
	count: number
	center: Int8Array
	kind: Uint8Array
	type: Uint8Array
	size: Int8Array
	diameter: Float64Array
	mass: Float64Array
	age: Float64Array
	axis: Float64Array
	eccentricity: Float64Array
	inclination: Float64Array
	years: Float64Array
	sharedWith: Int16Array
	trojanAngle: Int8Array
}
