import type { Stars } from "@/model/star/types"
import type { Rng } from "@/shared/random/types"

export type AddParams = { rng: Rng; stars: Stars; parent: number; role: number; sunlike?: boolean }

export type CompanionsParams = { rng: Rng; stars: Stars; star: number; target: number }
