import type { CATALOG } from "@/model/planet/catalog"
import type { Rng } from "@/shared/random/types"

export type PlanetType = (typeof CATALOG.TYPES)[number]

export type Mix = { types: Uint8Array; weights: Float64Array }

export type KindParams = { rng: Rng; zone: number }

export type SizeParams = { rng: Rng; kind: number }

export type PickParams = { rng: Rng; mix: Mix }

export type DiameterParams = { rng: Rng; size: number }

export type WithinParams = { size: number; diameter: number }

export type MassParams = { density: number; diameter: number }

export type PlanetBulk = { mass: number; diameter: number }

export type TypeParams = KindParams & { kind: number; scorched: boolean }

export type PlanetParams = { rng: Rng; kind: number; size: number; type: number; scorched: boolean; axis: number; luminosity: number; age: number }

export type Planet = PlanetBulk & { type: number; material: number }

export type Ground = { material: number; density: number }

export type CarbonParams = PlanetBulk & { material: number; spectral: number }

export type DensityParams = Pick<PlanetParams, "rng" | "size" | "axis" | "luminosity" | "age">

export type AsteroidParams = { rng: Rng; material: number }
