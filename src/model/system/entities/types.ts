import type { Bodies } from "@/model/system/bodies/types"
import type { Moons } from "@/model/system/moons/types"
import type { System } from "@/model/system/types"

export type EntityRef = { system: System; entity: number }

export type World = {
	material: number
	type: number
	kind: number
	diameter: number
	mass: number
	kelvin: number
	surface: number
	hottest: number
	heat: number
	thaw: number
	frozen: boolean
	lock: number
	tilt: number
	day: number
	air: number
	pressure: number
	chemistry: number
	water: number
	age: number
	crusted: number
	adrift: boolean
}

export type Sun = { mass: number; luminosity: number; axis: number; eccentricity: number; age: number; protostar: boolean }

export type DesignationParams = EntityRef & { within: string }

export type WorldRow = { worlds: Bodies | Moons; row: number }
