import type { PLANET } from "@/model/planet"

export type PlanetLook = (typeof PLANET.TYPES)[number]

export type Surface = "rock" | "molten" | "land" | "ocean" | "clouds" | "giant" | "locked"

export type PlanetPaint = { surface: Surface; color: string; accent: string }

export type PlanetParams = { ctx: CanvasRenderingContext2D; look: PlanetLook; color: string; random: () => number; light: number; texture: ImageBitmap | null }

export type LayerParams = { ctx: CanvasRenderingContext2D; random: () => number; paint: PlanetPaint; light: number; texture: ImageBitmap | null }
