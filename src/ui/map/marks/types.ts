import type * as THREE from "three"

export type MarkParams = { scene: THREE.Scene; positions: Float32Array }

export type MarkLayer = {
	set: (systems: Int32Array | null) => void
	style: (style: { sizePx: number; strokePx: number }) => void
	dispose: () => void
}
