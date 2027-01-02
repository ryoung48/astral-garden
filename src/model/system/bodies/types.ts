import type { Sunlight } from "@/model/climate/types"
import type { Planet } from "@/model/planet/types"
import type { Stars } from "@/model/star/types"
import type { Belts } from "@/model/system/belts/types"
import type { Conditions } from "@/model/system/conditions/types"
import type { Moons } from "@/model/system/moons/types"
import type { Bands, RegionRef, Regions } from "@/model/system/regions/types"
import type { Slots } from "@/model/system/slots/types"
import type { Rng } from "@/shared/random/types"

export type Bodies = Conditions & {
	count: number
	center: Int8Array
	kind: Uint8Array
	type: Uint8Array
	size: Int8Array
	diameter: Float64Array
	mass: Float64Array
	age: Float64Array
	axis: Float64Array
	eccentricity: Float64Array
	inclination: Float64Array
	years: Float64Array
	sharedWith: Int16Array
	trojanAngle: Int8Array
}

export type FillParams = RegionRef & {
	rng: (stage: string) => Rng
	stars: Stars
	slots: Slots
	bodies: Bodies
	belts: Belts
	moons: Moons
	draft: boolean
}

export type AsteroidsParams = { rng: Rng; climates: Rng; stars: Stars; regions: Regions; bodies: Bodies; belts: Belts; moons: Moons }

export type Spot = { axis: number; mass: number }

export type SettleParams = RegionRef & {
	rng: () => Rng
	bands: Bands
	previous: Spot
	floor: number
	axis: number
	kind: number
	size: number
	type: number
	scorched: boolean
	age: number
}

export type Settled = Planet & { axis: number }

export type RecordParams = RegionRef & { bodies: Bodies; sun: Sunlight; kind: number; size: number; planet: Settled }

export type OrbitParams = { rng: Rng; stars: Stars; bodies: Bodies; body: number; host: number; anomaly: number; stretch: number }

export type CrowdedParams = RegionRef & { bands: Bands; axis: number; spread: number }

export type SurroundParams = FillParams & {
	stream: Rng
	climates: Rng
	sun: Sunlight
	body: number
	bands: Bands
	spread: number
	scorched: boolean
	home: boolean
}

export type SlotParams = FillParams & { stream: Rng; climates: Rng; sun: Sunlight; body: number }

export type SharerParams = SlotParams & { kind: number; size: number; axis: number }

export type BeltParams = FillParams & { stream: Rng; sun: Sunlight; body: number; slot: number }

export type ChunkParams = SlotParams & { slot: number; size: number; stretch: number }

export type YoungParams = SlotParams & { slot: number; chunks: number }
