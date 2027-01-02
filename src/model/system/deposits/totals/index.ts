import { SYSTEM } from "@/model/system"
import { DEPOSITS } from "@/model/system/deposits"
import type { TotalsParams } from "@/model/system/deposits/totals/types"
import { ENTITIES } from "@/model/system/entities"
import { ROOM } from "@/model/system/room"

const KINDS = DEPOSITS.RESOURCES.length

function of({ seed, systems, homes }: TotalsParams): Uint16Array {
	const capitals = new Set(homes)
	const totals = new Uint16Array(systems.length * KINDS)
	const amounts = new Uint8Array(KINDS)
	const room = ROOM.create()
	for (const [at, index] of systems.entries()) {
		const system = SYSTEM.generate({ room, seed, system: index, capital: capitals.has(index) })
		for (let entity = 0; entity < ENTITIES.count(system); entity++) {
			DEPOSITS.fill({ system, entity, amounts })
			for (let resource = 0; resource < KINDS; resource++) totals[at * KINDS + resource]! += amounts[resource]!
		}
	}
	return totals
}

export const DEPOSIT_TOTALS = { KINDS, of }
