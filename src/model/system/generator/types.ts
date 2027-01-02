export type Stage = "stars" | "places" | "moons" | "worlds"

export type Generator = { device: GPUDevice; layout: GPUBindGroupLayout; pipelines: Record<Stage, GPUComputePipeline> }

export type Asked = { system: number; capital?: boolean }

export type Room = { bodies: number; moons: number; belts: number }

export type Batch = { count: number; systems: ArrayBuffer; bodies: ArrayBuffer; moons: ArrayBuffer; belts: ArrayBuffer }

export type RunParams = { generator: Generator; seed: string; asked: Uint32Array; searching: boolean; room: Room }

export type GenerateParams = { generator: Generator; seed: string; systems: Asked[] }

export type Used = Room & { hosts: number }

export type Columns<T> = { [K in keyof T]: [word: number, column: new (length: number) => T[K]] }

export type TableParams<T> = { columns: Columns<T>; buffer: ArrayBuffer; rows: number[]; words: number }
