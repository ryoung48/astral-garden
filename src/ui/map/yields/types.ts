import type { Galaxy } from "@/model/galaxy/types"

export type YieldsParams = { canvas: HTMLCanvasElement; galaxy: Galaxy; seed: string; onChange: () => void }

export type YieldsView = { left: number; top: number; scale: number; starPx: number; spacingPx: number }

export type Yields = {
	draw: (view: YieldsView) => void
	only: (systems: Int32Array | null) => void
	dispose: () => void
}
