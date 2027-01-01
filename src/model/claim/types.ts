import type { Galaxy } from "@/model/galaxy/types"

export type ProgressParams = { elapsed: number; bodies: number }

export type ClaimProgress = { phase: number; share: number }

export type TargetParams = { galaxy: Galaxy; owner: Int16Array; reserved: Uint8Array; borderHead: Int32Array; borderNext: Int32Array; nation: number }

export type TargetResult = { target: number; source: number }

export type DistanceParams = { positions: Float32Array; from: number; to: number }
