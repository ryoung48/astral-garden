import type { Rng } from "@/shared/random/types"

export type Habitat = {
	air: number
	thickness: number
	hazards: number
	liquid: number
	kelvin: number
	hottest: number
	coldest: number
	age: number
}

export type LifeParams = Habitat & { rng: Rng; scorched: boolean }

export type Biosphere = { life: number; luck: number; ecology: number; air: number }

export type EcologyParams = { rng: Rng; life: number; oxygen: boolean }
