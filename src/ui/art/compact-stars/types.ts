import type { TOKENS } from "@/ui/components/tokens"

export type CompactLook = keyof typeof TOKENS.system.compactStars
export type CompactStarParams = {
	ctx: CanvasRenderingContext2D
	look: CompactLook
	color: string
	random: () => number
}
export type CoreParams = Omit<CompactStarParams, "look"> & {
	radius: number
}
export type FieldParams = Pick<CompactStarParams, "ctx" | "color"> & {
	loops: readonly number[]
	core: number
}
export type BeamParams = Pick<CompactStarParams, "ctx" | "color"> & {
	reach: number
}
export type WispParams = Pick<CompactStarParams, "ctx" | "color"> & {
	wisps: readonly number[]
	front: boolean
}
