export type SceneryParams = { seed: string; positions: Float32Array; homes: Int32Array }

export type StarCloud = { positions: Float32Array; colors: Float32Array; offsets: Float32Array; scales: Float32Array }

export type Scenery = { stars: StarCloud; holes: StarCloud; nebulae: Float32Array }
