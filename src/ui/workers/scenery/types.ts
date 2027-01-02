import type { Batch } from "@/model/system/generator/types"

export type SceneryParams = { parts: Batch[]; partSize: number; positions: Float32Array }

export type BuildParams = { seed: string; positions: Float32Array; homes: Int32Array }

export type StarCloud = { positions: Float32Array; colors: Float32Array; offsets: Float32Array; scales: Float32Array }

export type Scenery = { stars: StarCloud; holes: StarCloud; nebulae: Float32Array }
