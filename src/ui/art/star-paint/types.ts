export type GlowParams = {
	ctx: CanvasRenderingContext2D
	radius: number
	stops: readonly (readonly [number, string])[]
}
export type PatchParams = {
	ctx: CanvasRenderingContext2D
	random: () => number
	tints: readonly string[]
	count: number
	size: number
	stretch: number
	alpha: string
}
export type DustPalette = {
	inner: number
	outer: number
	aspect: number
	hot: string
	shadow: string
}
export type Streak = {
	color: string
	alpha: number
	width: number
	distance: number
	start: number
	end: number
}
export type ScatterParams = {
	random: () => number
	color: string
	palette: DustPalette
	count: number
}
export type DustParams = {
	ctx: CanvasRenderingContext2D
	streaks: readonly Streak[]
	aspect: number
	front: boolean
}
