import { SYSTEM } from "@/model/system"
import { DEPOSITS } from "@/model/system/deposits"
import type { TotalsParams } from "@/model/system/deposits/totals/types"
import { ENTITIES } from "@/model/system/entities"
import { ROOM } from "@/model/system/room"

const KINDS = DEPOSITS.RESOURCES.length
const STRIDE = KINDS + 1

function of({ seed, systems, homes }: TotalsParams): Uint16Array {
	const capitals = new Set(homes)
	const totals = new Uint16Array(systems.length * STRIDE)
	const amounts = new Uint8Array(KINDS)
	const room = ROOM.create()
	for (const [at, index] of systems.entries()) {
		const system = SYSTEM.generate({ room, seed, system: index, capital: capitals.has(index) })
		for (let entity = 0; entity < ENTITIES.count(system); entity++) {
			if (DEPOSITS.isHabitable({ system, entity })) {
				totals[at * STRIDE + KINDS]!++
				continue
			}
			DEPOSITS.fill({ system, entity, amounts })
			for (let resource = 0; resource < KINDS; resource++) totals[at * STRIDE + resource]! += amounts[resource]!
		}
	}
	return totals
}

export const DEPOSIT_TOTALS = { KINDS, STRIDE, of }
