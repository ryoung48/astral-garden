import type { Rng } from "@/shared/random/types"

export type Pieces = { major: number; majorCount: number; minor: number; minorCount: number; small: number }

export type Continents = { gathering: number; land: Pieces; sea: Pieces }

export type ContinentParams = { rng: Rng; water: number }

export type SplitParams = { rng: Rng; share: number; gathering: number }

export type CountParams = { rng: Rng; share: number; min: number; max: number }
