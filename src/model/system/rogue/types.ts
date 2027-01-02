import type { Stars } from "@/model/star/types"

export type GenerateParams = { stars: Stars; seed: string }

export type Build = { kind: number; size: number; type: number }
