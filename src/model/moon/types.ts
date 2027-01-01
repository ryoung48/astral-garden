import type { PlanetBulk } from "@/model/planet/types"
import type { Rng } from "@/shared/random/types"

export type Parent = PlanetBulk & { kind: number; size: number }

export type CountParams = { rng: Rng; size: number; crowded: boolean }

export type MoonSizeParams = { rng: Rng; parent: Parent }

export type RolledSize = { size: number; twin: boolean }

export type MirrorParams = { value: number; most: number }

export type TwinParams = { parent: PlanetBulk; moon: PlanetBulk }

export type MoonTypeParams = { rng: Rng; parent: Parent; kind: number; size: number; diameter: number; zone: number; close: boolean; scorched: boolean }

export type MoonParams = { rng: Rng; parent: Parent; axis: number; luminosity: number; age: number; largest: number }

export type Moon = PlanetBulk & { size: number; material: number }
