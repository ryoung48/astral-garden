import type * as THREE from "three"
import type { Galaxy } from "@/model/galaxy/types"
import type { Snapshot } from "@/model/world/types"
import type { TerritoryView } from "@/ui/map/territory/types"

export type OverlayParams = { scene: THREE.Scene; galaxy: Galaxy; onChange: () => void }

export type Overlay = {
	update: (snapshot: Snapshot) => void
	resize: (size: { width: number; height: number }) => void
	spacing: number
	scale: (size: { ringPx: number; detail: number; borderHalfWidthPx: number; territoryOpacity: number }) => void
	compile: (view: TerritoryView) => Promise<unknown>
	prepare: (view: TerritoryView) => void
	dispose: () => void
}
