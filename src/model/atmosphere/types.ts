import type { Rng } from "@/shared/random/types"

export type Atmosphere = { air: number; thickness: number; oddity: number; hazards: number; pressure: number }

export type AtmosphereParams = {
	rng: Rng
	code: number
	type: number
	size: number
	gravity: number
	liquid: number
	warmth: number
	age: number
	irradiated: boolean
}

export type Profile = Omit<Atmosphere, "pressure" | "hazards"> & { tainted: boolean; caustic: boolean }

export type YouthParams = { rng: Rng; size: number; protostar: boolean }

export type CodeParams = { air: number; thickness: number; tainted: boolean }

export type ThinnedParams = Pick<Atmosphere, "air" | "hazards" | "pressure">
