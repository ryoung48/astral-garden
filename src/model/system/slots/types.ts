import type { Stars } from "@/model/star/types"
import type { Bands, RegionRef } from "@/model/system/regions/types"
import type { Worlds } from "@/model/system/worlds/types"
import type { Rng } from "@/shared/random/types"

export type Slots = {
	count: number
	number: Float64Array
	spread: Float64Array
	kind: Uint8Array
	anomaly: Uint8Array
	trojans: Uint8Array
	home: number
}

export type Anomalies = { region: Uint8Array; type: Uint8Array }

export type AnomaliesParams = { rng: Rng; regions: number; paired: boolean }

export type Range = { min: number; max: number }

export type BaselineParams = RegionRef & { rng: Rng; stars: Stars; total: number; range: Range }

export type Baseline = { index: number; number: number }

export type WalkParams = {
	rng: Rng
	slots: Slots
	zones: Bands
	first: number
	steps: number
	start: number
	spread: number
	direction: number
	limit: number
}

export type LayoutParams = { rng: Rng; slots: Slots; zones: Bands; range: Range; total: number; baseline: Baseline }

export type AssignParams = { rng: Rng; slots: Slots; ordinary: number; kind: number; count: number; skip: number; home: number }

export type PlaceParams = RegionRef & { rng: (stage: string) => Rng; stars: Stars; worlds: Worlds; anomalies: Anomalies; capital: boolean }

export type ReorderParams<T> = { from: T; to: T; order: Uint8Array }
