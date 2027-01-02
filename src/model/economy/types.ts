import type { Prospects } from "@/model/economy/prospects/types"
import type { Rules } from "@/model/economy/rules/types"
import type { World } from "@/model/world/types"

export type Economy = {
	world: World
	prospects: Prospects
	rules: Rules
	year: number
	seen: number
	colonies: number
	home: Int32Array
	openHead: Int32Array
	openNext: Int32Array
	next: Int32Array
	distance: Float32Array
	room: Float32Array
	mostPeople: Float32Array
	hardship: Float32Array
	ceiling: Float32Array
	specialty: Int8Array
	people: Float64Array
	stability: Float32Array
	output: Float32Array
	stations: Float64Array
	stock: Float64Array
	made: Float64Array
	need: Float64Array
	met: Float64Array
	spare: Float64Array
	capacity: Float64Array
}

export type EconomyParams = { world: World; prospects: Prospects; rules?: Rules }

export type NationParams = { economy: Economy; nation: number }

export type LiveParams = { economy: Economy; colony: number; at: number }

export type WorkParams = LiveParams & { goodsRunning: number; alloysRunning: number }

export type FoundParams = NationParams & { prospect: number }

export type RoomParams = { rules: Rules; score: number }

export type PlaceParams = NationParams & { system: number; size: number; room: number }

export type AdvanceParams = { economy: Economy; years: number }
