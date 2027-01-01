import type { Rng } from "@/shared/random/types"

export type Crust = { name: string; note: string }

export type CrustParams = {
	rng: Rng
	kind: number
	type: number
	chemistry: number
	water: number
	kelvin: number
	gravity: number
	age: number
	stress: number
}

export type SettingParams = Omit<CrustParams, "rng">
