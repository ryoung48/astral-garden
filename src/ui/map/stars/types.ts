import type * as THREE from "three"
import type { Scenery, StarCloud } from "@/ui/workers/scenery/types"

export type StarStyle = { sizePx: number; spreadWorld: number; opacity: number }

export type StarLayer = {
	meshes: THREE.Points[]
	style: (style: StarStyle) => void
	dispose: () => void
}

export type StarParams = Pick<Scenery, "stars" | "holes">

export type CloudParams = StarCloud
