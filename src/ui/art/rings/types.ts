import type { Rings } from "@/model/rings/types"
import type { SurfaceParams } from "@/ui/workers/surfaces/types"

export type RingArt = { sprite: HTMLCanvasElement; outer: number; across: [number, number]; toward: [number, number]; nearSide: 1 | -1 }

export type CreateParams = { rings: Rings; surface: SurfaceParams }

export type SpriteParams = CreateParams & { shadow: { angle: number; length: number }; lit: boolean }

export type DrawParams = { ctx: CanvasRenderingContext2D; art: RingArt }
