import type { Bodies } from "@/model/system/bodies/types"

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

export type BlanketOfParams = { worlds: Pick<Conditions, "air" | "pressure"> & Pick<Bodies, "kind" | "mass" | "diameter">; row: number; luminosity: number }

export type SeismicOfParams = { worlds: Pick<Conditions, "heat" | "surge">; row: number }
