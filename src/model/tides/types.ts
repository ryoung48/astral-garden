import type { PlanetBulk } from "@/model/planet/types"
import type { Rng } from "@/shared/random/types"

export type Spin = { size: number; eccentricity: number; tilt: number; dense: boolean; age: number }

export type StarPullParams = { axis: number; hostMass: number; moonSizes: number }

export type MoonPullParams = { size: number; diameters: number; siblings: number }

export type PlanetPullParams = { diameters: number; tilt: number; mass: number }

export type LockParams = { rng: Rng; modifier: number }

export type HeatParams = { planet: PlanetBulk; moon: PlanetBulk; distance: number; days: number; eccentricity: number }
