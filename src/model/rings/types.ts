import type { PlanetBulk } from "@/model/planet/types"

export type RingParams = PlanetBulk & { kind: number; protostar: boolean }

export type Rings = { tier: number; inner: number; outer: number; reach: number; tint: number; opacity: number }
