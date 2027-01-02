export type Stage = "stars" | "places" | "moons" | "worlds"

export type Generator = { device: GPUDevice; layout: GPUBindGroupLayout; pipelines: Record<Stage, Promise<GPUComputePipeline>> }

export type Room = { bodies: number; moons: number; belts: number }

export type Batch = { systems: ArrayBuffer; bodies: ArrayBuffer; moons: ArrayBuffer; belts: ArrayBuffer }

export type Galaxy = { seed: string; systems: Int32Array; homes: Int32Array }

export type GenerateParams = Galaxy & { generator: Generator }

export type Try = { system: number; capital: boolean; attempt: number }

export type RunParams = { generator: Generator; seed: string; tries: Try[]; stages: Stage[]; searching: boolean }

export type Run = { used: Room; buffers: GPUBuffer[] }

export type ReadParams = { device: GPUDevice; parts: [from: GPUBuffer, words: number][] }
