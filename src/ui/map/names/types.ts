import type { Galaxy } from "@/model/galaxy/types"
import type { Snapshot } from "@/model/world/types"

export type NamesParams = { canvas: HTMLCanvasElement; galaxy: Galaxy; names: string[]; spacing: number; onChange: () => void }

export type NamesView = { left: number; top: number; scale: number; dimmed: boolean }

export type Lettering = { nation: number; x: number; y: number; angle: number; fontPx: number; length: number }

export type Names = {
	update: (snapshot: Snapshot) => void
	draw: (view: NamesView) => void
	dispose: () => void
}
