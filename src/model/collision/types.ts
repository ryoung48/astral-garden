import type { PlanetBulk } from "@/model/planet/types"
import type { World } from "@/model/system/entities/types"

export type HappensParams = PlanetBulk & { type: number; sapient: boolean }

export type Collision = { partner: World; size: number; apart: number; angle: number; toward: number }
