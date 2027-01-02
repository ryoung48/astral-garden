import type { Stars } from "@/model/star/types"
import type { Room } from "@/model/system/room/types"

export type GenerateParams = { stars: Stars; seed: string; room?: Room }

export type Build = { kind: number; size: number; type: number }
