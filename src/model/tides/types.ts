import type { PlanetBulk } from "@/model/planet/types"
import type { Rng } from "@/shared/random/types"

export type Grip = { size: number; eccentricity: number; tilt: number; pressure: number; age: number }

export type Spin = { day: number; tilt: number; lock: number }

export type StarPullParams = { axis: number; hostMass: number; moonSizes: number }

export type MoonPullParams = { size: number; diameters: number; siblings: number }

export type PlanetPullParams = { diameters: number; tilt: number; mass: number }

export type DayParams = { rng: Rng; step: number; extra: number }

export type SettleParams = Spin & { rng: Rng; modifier: number; period: number }

export type HeatParams = { planet: PlanetBulk; moon: PlanetBulk; distance: number; days: number; eccentricity: number }
