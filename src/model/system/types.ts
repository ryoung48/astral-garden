import type { Stars } from "@/model/star/types"
import type { Belts } from "@/model/system/belts/types"
import type { Bodies } from "@/model/system/bodies/types"
import type { Moons } from "@/model/system/moons/types"
import type { Slots } from "@/model/system/slots/types"

export type SystemRef = { seed: string; system: number; capital?: boolean }

export type Generated = { stars: Stars; bodies: Bodies; belts: Belts; moons: Moons }

export type System = Generated & { names?: string[] }

export type CapacityParams = { slots: Slots; young: boolean }
export type AroundParams = { stars: Stars; seed: string; capital: boolean }
