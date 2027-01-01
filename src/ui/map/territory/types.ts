import type * as THREE from "three"
import type { Galaxy } from "@/model/galaxy/types"

export type TerritoryParams = { scene: THREE.Scene; galaxy: Galaxy; palette: { r: number; g: number; b: number }[] }

export type TerritoryStyle = { borderHalfWidthPx: number; borderOpacity: number; opacity: number }

export type TerritoryView = { renderer: THREE.WebGLRenderer; camera: THREE.OrthographicCamera }

export type TerritoryLayer = {
	spacing: number
	set: (system: number, nation: number) => void
	commit: () => void
	style: (style: TerritoryStyle) => void
	compile: (view: TerritoryView) => Promise<unknown>
	prepare: (view: TerritoryView) => void
	dispose: () => void
}
