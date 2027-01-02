import type { Sunlight } from "@/model/climate/types"

export type Stage = Pick<Sunlight, "age" | "protostar" | "primordial">

export type GrowParams = { sun: Stage; kind: number; size: number }

export type Growth = { kind: number; size: number; chunks: number }

export type ChunkParams = { sun: Stage; die: number }
