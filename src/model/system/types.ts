import type { Stars } from "@/model/star/types"
import type { Belts } from "@/model/system/belts/types"
import type { Bodies } from "@/model/system/bodies/types"

export type SystemRef = { seed: string; system: number }

export type System = { stars: Stars; bodies: Bodies; belts: Belts }
