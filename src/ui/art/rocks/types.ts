export type RockParams = { path: Path2D; random: () => number; x: number; y: number; radius: number }

export type FieldParams = { random: () => number; radius: number; metal: number; stone: number; carbon: number }

export type RockField = { color: string; path: Path2D }[]

export type DrawParams = { ctx: CanvasRenderingContext2D; fields: RockField }

export type SpecimenParams = FieldParams & { ctx: CanvasRenderingContext2D }

export type BoulderParams = Omit<RockParams, "path"> & { ctx: CanvasRenderingContext2D; color: string }
