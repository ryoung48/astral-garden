export type Finish = "ground" | "water" | "glow" | "gas"

export type SurfaceParams = {
	pixels: number
	map: string
	finish: Finish
	relief: number
	clouds: { map: string; cover: number; spin: number } | null
	air: { color: string; depth: number } | null
	locked: boolean
	light: number
	spin: number
	lean: number
	nod: number
	tint: number[]
}

export type Vector = [number, number, number]

export type Globe = { pole: Vector; prime: Vector; east: Vector }

export type GlobeParams = Pick<SurfaceParams, "locked" | "spin" | "lean" | "nod"> & { star: Vector }

export type Sheet = { width: number; height: number; data: Uint8ClampedArray }

export type SampleParams = { sheet: Sheet; panel: number; channel: number }

export type PaintParams = SurfaceParams & { sheet: Sheet; weather: Sheet | null }
