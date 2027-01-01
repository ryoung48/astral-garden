export type AtlasParams = {
	pixels: number
	shapes: number
	reach: number
	ramps: string[][]
	light: { across: number; toward: number; fill: number; power: number }
}

export type Vector = [number, number, number]

export type Pit = { at: Vector; size: number; depth: number }

export type Facet = { at: Vector; reach: number }

export type Boulder = { seed: number; stretch: Vector; facets: Facet[]; pits: Pit[] }

export type Shaded = { light: Float32Array; tone: Float32Array; cover: Float32Array }

export type TileParams = { boulder: Boulder; pixels: number; reach: number; light: AtlasParams["light"] }
