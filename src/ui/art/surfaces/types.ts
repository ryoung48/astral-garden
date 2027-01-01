import type { PLANET } from "@/model/planet"
import type { World } from "@/model/system/entities/types"
import type { Finish } from "@/ui/workers/surfaces/types"

export type PlanetLook = (typeof PLANET.TYPES)[number]

export type Style = {
	color: string
	maps: number
	finish: Finish
	relief: number
	clouds: number
	air: string | null
	depth: number
	locked: boolean
}

export type Surfaces = ReadonlyMap<number, ImageBitmap>

export type RequestParams = { world: World; light: number; radius: number }

export type DrawParams = { ctx: CanvasRenderingContext2D; color: string; light: number; surface: ImageBitmap | undefined }
