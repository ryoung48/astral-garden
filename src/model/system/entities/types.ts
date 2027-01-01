import type { System } from "@/model/system/types"

export type EntityRef = { system: System; entity: number }

export type World = {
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
}

export type Sun = { mass: number; luminosity: number; axis: number; age: number }

export type DesignationParams = EntityRef & { within: string }
