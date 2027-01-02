import type { Stars } from "@/model/star/types"

export type SiblingsParams = { stars: Stars; inner: number; outer: number }

export type PassParams = { axis: number; eccentricity: number; massRatio: number }

export type StabilityParams = { axis: number; eccentricity: number; share: number }
