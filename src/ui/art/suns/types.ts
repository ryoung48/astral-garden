import type { TOKENS } from "@/ui/components/tokens"

export type Sun = {
	radius: number
	limb: string
	granules: number
	granuleSize: number
	spots: number
	flares: number
	rays: number
	bands: number
}
export type SunLook = keyof typeof TOKENS.system.suns

export type SunParams = {
	ctx: CanvasRenderingContext2D
	look: SunLook
	color: string
	random: () => number
}
export type LayerParams = Omit<SunParams, "look"> & { sun: Sun }
