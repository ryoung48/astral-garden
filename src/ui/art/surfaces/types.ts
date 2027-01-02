import type { MAKEUP } from "@/model/climate/makeup"
import type { Collision } from "@/model/collision/types"
import type { PLANET } from "@/model/planet"
import type { Rings } from "@/model/rings/types"
import type { World } from "@/model/system/entities/types"
import type { Rng } from "@/shared/random/types"
import type { RingArt } from "@/ui/art/rings/types"
import type { Colors, Kind, SurfaceParams } from "@/ui/workers/surfaces/types"

export type PlanetLook = (typeof PLANET.TYPES)[number]

export type Look = { color: string; air?: string } & Record<string, string | string[]>

export type Band = { above: number; looks: Look[]; patterns?: Record<string, number[]>[] }

export type Variant = "quiet" | "active" | (typeof MAKEUP.CHEMISTRIES)[number]

export type Style = {
	kind: Kind
	relief: number
	clouds: number
	air: SurfaceParams["air"]
	dials: Record<string, number[]>
	colors: Colors
	looks: Look[]
	bands?: Band[]
	variants?: Partial<Record<Variant, Partial<Style>>>
	frozen?: { color: string }
}

export type Youth = "magma" | "scarred" | "giant"

export type YoungAir = { air: string; cloud: string }

export type SmolderParams = { world: World; youth: Youth; thickness: number; rng: Rng }

export type Liquid = { color: string; air: string; cloud: string; ramp: string[]; water: string[]; snow: string[]; ice: string[] }

export type Globe = { surface: ImageBitmap; reach: number; rings: RingArt | null }

export type Surfaces = ReadonlyMap<number, Globe>

export type RequestParams = { world: World; rings: Rings | null; light: number; radius: number }

export type FrostParams = Pick<World, "type" | "thaw" | "lock">

export type ImpactParams = { collision: Collision; light: number; radius: number }

export type DrawParams = { ctx: CanvasRenderingContext2D; color: string; light: number; globe: Globe | undefined }
