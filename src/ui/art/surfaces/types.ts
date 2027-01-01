import type { PLANET } from "@/model/planet"
import type { World } from "@/model/system/entities/types"
import type { Colors, Kind, SurfaceParams } from "@/ui/workers/surfaces/types"

export type PlanetLook = (typeof PLANET.TYPES)[number]

export type Look = { color: string } & Record<string, string | string[]>

export type Style = {
	kind: Kind
	relief: number
	clouds: number
	air: SurfaceParams["air"]
	dials: Record<string, number[]>
	colors: Colors
	looks: Look[]
	bands?: { above: number; looks: Look[] }[]
	frozen?: { color: string }
}

export type Liquid = { color: string; air: string; cloud: string; ramp: string[]; water: string[]; snow: string[]; ice: string[] }

export type Surfaces = ReadonlyMap<number, ImageBitmap>

export type RequestParams = { world: World; light: number; radius: number }

export type DrawParams = { ctx: CanvasRenderingContext2D; color: string; light: number; surface: ImageBitmap | undefined }
