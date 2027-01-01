import type { Galaxy } from "@/model/galaxy/types"
import type { Snapshot } from "@/model/world/types"

export type SceneParams = { canvas: HTMLCanvasElement; galaxy: Galaxy; seed: string; onPick: (system: number) => void }

export type SceneHandle = { update: (snapshot: Snapshot) => void; resetCamera: () => void; dispose: () => void }
