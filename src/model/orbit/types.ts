import type { Rng } from "@/shared/random/types"

export type YearsParams = { axis: number; mass: number }

export type WarmthParams = { luminosity: number; axis: number }

export type HeatedAxisParams = { luminosity: number; kelvin: number }

export type SpacingParams = { axis: number; innerMass: number; outerMass: number; hostMass: number }

export type EccentricityParams = { rng: Rng; modifier: number }

export type MoonDaysParams = { distance: number; mass: number }

export type HillParams = { axis: number; mass: number; hostMass: number }
