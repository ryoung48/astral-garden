export type RockParams = { path: Path2D; random: () => number; x: number; y: number; radius: number }

export type FieldParams = { random: () => number; radius: number; metal: number; stone: number; carbon: number }

export type RockField = {
	plain: { color: string; path: Path2D }[]
	count: number
	x: Float32Array
	y: Float32Array
	size: Float32Array
	material: Uint8Array
	shape: Uint8Array
	flip: Int8Array
}

export type Atlas = ImageBitmap | null

export type View = { left: number; right: number; top: number; bottom: number }

export type DrawParams = { ctx: CanvasRenderingContext2D; field: RockField; atlas: Atlas; view: View }

export type SpecimenParams = FieldParams & { ctx: CanvasRenderingContext2D; atlas: Atlas }
