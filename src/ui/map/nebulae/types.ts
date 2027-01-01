import type * as THREE from "three"

export type NebulaParams = { centers: Float32Array }

export type NebulaLayer = { mesh: THREE.Mesh; dispose: () => void }
