import type { CATALOG } from "@/model/planet/catalog"

export type PlanetType = (typeof CATALOG.TYPES)[number]

export type PlanetBulk = { mass: number; diameter: number }
