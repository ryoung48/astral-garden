import type { Galaxy } from "@/model/galaxy/types"

export type Snapshot = {
	day: number
	bodies: Uint8Array
	owner: Int16Array
	log: Int32Array
	logged: number
	held: Uint32Array
	order: Uint32Array
	target: Int32Array
	source: Int32Array
	began: Int32Array
}

export type World = Snapshot & {
	galaxy: Galaxy
	reserved: Uint8Array
	borderHead: Int32Array
	borderNext: Int32Array
	dueHead: Int32Array
	dueNext: Int32Array
	due: Int32Array
}

export type CreateParams = { galaxy: Galaxy; seed: string }

export type AdvanceParams = { world: World; days: number }

export type NationRef = { world: World; nation: number }

export type GainParams = NationRef & { system: number }

export type LatestParams = { snapshot: Snapshot; back: number }
