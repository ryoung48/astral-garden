import { HABITABILITY } from "@/model/habitability"
import { SYSTEM } from "@/model/system"
import { DEPOSITS } from "@/model/system/deposits"
import type { TotalsParams } from "@/model/system/deposits/totals/types"
import { ENTITIES } from "@/model/system/entities"
import { NATIVES } from "@/model/system/natives"
import { ROOM } from "@/model/system/room"
import { SURVEY } from "@/model/system/survey"

const KINDS = DEPOSITS.RESOURCES.length
const SCORES = HABITABILITY.BASE
const NATIVES_FROM = KINDS + SCORES
const STRIDE = NATIVES_FROM + NATIVES.KINDS.length

function of({ seed, systems, homes }: TotalsParams): Uint16Array {
	const capitals = new Set(homes)
	const totals = new Uint16Array(systems.length * STRIDE)
	const amounts = new Uint8Array(KINDS)
	const room = ROOM.create()
	for (const [at, index] of systems.entries()) {
		const system = SYSTEM.generate({ room, seed, system: index, capital: capitals.has(index) })
		for (let entity = 0; entity < ENTITIES.count(system); entity++) {
			const ref = { system, entity }
			const score = SURVEY.habitability(ref)
			const native = NATIVES.kindOf(ref)
			if (native !== NATIVES.NONE) totals[at * STRIDE + NATIVES_FROM + native]!++
			if (score > 0 && native !== NATIVES.PRIMITIVES) totals[at * STRIDE + KINDS + Math.min(score, SCORES) - 1]!++
			if (DEPOSITS.isHabitable(ref)) continue
			DEPOSITS.fill({ ...ref, amounts })
			for (let resource = 0; resource < KINDS; resource++) totals[at * STRIDE + resource]! += amounts[resource]!
		}
	}
	return totals
}

export const DEPOSIT_TOTALS = { KINDS, NATIVES_FROM, STRIDE, of }
