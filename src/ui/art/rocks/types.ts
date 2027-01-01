export type FieldParams = { random: () => number; radius: number; metal: number; stone: number; carbon: number; ice: number }

export type Rocks = { count: number; x: Float32Array; y: Float32Array; size: Float32Array; material: Uint8Array; shape: Uint8Array; flip: Int8Array }

export type RockField = { radius: number; patches: Rocks[]; variant: Uint8Array; flip: Int8Array; baked: ImageBitmap | null }

export type Atlas = ImageBitmap | null

export type View = { left: number; right: number; top: number; bottom: number }

export type Matrix = { a: number; b: number; c: number; d: number; e: number; f: number }

export type ScatterParams = { params: FieldParams; count: number; place: () => { x: number; y: number; size: number } }

export type RocksParams = { ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D; rocks: Rocks; atlas: ImageBitmap; base: Matrix }

export type DrawParams = { ctx: CanvasRenderingContext2D; field: RockField; atlas: Atlas; view: View }

export type SpecimenParams = FieldParams & { ctx: CanvasRenderingContext2D; atlas: Atlas }
