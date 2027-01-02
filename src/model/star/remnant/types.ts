import type { Rng } from "@/shared/random/types"

export type RemnantParams = { rng: Rng; spectral: number }

export type RemnantMassParams = RemnantParams & { parentMass: number }

export type RemnantBodyParams = RemnantParams & { mass: number }
