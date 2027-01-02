import type { Rings } from "@/model/rings/types"
import type { Target } from "@/ui/workers/surfaces/gpu/types"

export type GlobeKind = "rocky" | "icy" | "molten" | "baked" | "volcanic" | "living" | "restless" | "veil" | "banded" | "envelope"

export type Kind = GlobeKind | "craggy"

export type GlobeShaderParams = { kind: GlobeKind; cloudy: boolean }

export type Layer = { scale: number; octaves: number; rough: number; salt: number; mode?: "plain" | "ridged" | "eroded" }

export type Sketch = { layers: Record<string, Layer>; glsl: string }

export type Dials = Record<string, number>

export type Colors = Record<string, string[]>

export type SurfaceParams = {
	pixels: number
	kind: Kind
	seed: number
	dials: Dials
	colors: Colors
	relief: number
	air: { color: string; depth: number } | null
	cloud: string
	rings: Pick<Rings, "inner" | "outer" | "opacity"> | null
	locked: boolean
	light: number
	sunlight: number
	spin: number
	lean: number
	nod: number
}

export type Impact = { other: SurfaceParams; size: number; apart: number; angle: number; toward: number; reach: number; pixels: number }

export type DrawParams = { surface: SurfaceParams; impact: Impact | null }

export type Vector = [number, number, number]

export type GlobeParams = Pick<SurfaceParams, "locked" | "spin" | "lean" | "nod"> & { star: Vector }

export type PaintParams = { surface: SurfaceParams; picture: Target | null }

export type GlobePicture = Omit<SurfaceParams, "kind"> & { kind: GlobeKind; picture: Target | null }

export type CollideParams = { surface: SurfaceParams; impact: Impact }
