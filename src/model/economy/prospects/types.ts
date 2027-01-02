import type { Galaxy } from "@/model/galaxy/types"

export type Prospects = {
	stations: Uint16Array
	worldOffset: Int32Array
	size: Uint8Array
	score: Uint8Array
	system: Int32Array
	climate: Uint8Array
	primitive: Uint8Array
	deposits: Uint8Array
	homeClimate: Uint8Array
	homeScore: Uint8Array
}

export type ProspectsParams = { galaxy: Galaxy; seed: string; marginal?: boolean }
