import type { Galaxy } from "@/model/galaxy/types"
import type { Snapshot } from "@/model/world/types"

export type SceneParams = {
	canvas: HTMLCanvasElement
	yields: HTMLCanvasElement
	names: HTMLCanvasElement
	frame: Element
	galaxy: Galaxy
	seed: string
	nations: string[]
	onPick: (system: number) => void
	onHover: (system: number | null) => void
	onReady: () => void
}

export type SceneHandle = {
	update: (snapshot: Snapshot) => void
	mark: (systems: Int32Array | null) => void
	fit: () => void
	zoomBy: (direction: 1 | -1) => void
	focus: (system: number) => void
	dispose: () => void
}
