import { BIOSPHERE } from "@/model/biosphere"
import type { Prospects, ProspectsParams } from "@/model/economy/prospects/types"
import { SYSTEM } from "@/model/system"
import { DEPOSITS } from "@/model/system/deposits"
import type { Site } from "@/model/system/deposits/sites/types"
import { ENTITIES } from "@/model/system/entities"
import { NATIVES } from "@/model/system/natives"
import { ROOM } from "@/model/system/room"
import { SURVEY } from "@/model/system/survey"

const KINDS = DEPOSITS.RESOURCES.length
const CLIMATES: readonly Site[] = ["dry world", "cold world", "wet world"]

function of({ galaxy, seed, marginal = false }: ProspectsParams): Prospects {
	const { systemCount, homes } = galaxy
	const nationOf = new Map(Array.from(homes, (home, nation) => [home, nation]))
	const stations = new Uint16Array(systemCount * KINDS)
	const worldOffset = new Int32Array(systemCount + 1)
	const homeClimate = new Uint8Array(homes.length)
	const homeScore = new Uint8Array(homes.length)
	const size: number[] = []
	const score: number[] = []
	const systemOf: number[] = []
	const climate: number[] = []
	const primitive: number[] = []
	const deposits: number[] = []
	const amounts = new Uint8Array(KINDS)
	const room = ROOM.create()
	for (let index = 0; index < systemCount; index++) {
		const nation = nationOf.get(index)
		const system = SYSTEM.generate({ room, seed, system: index, capital: nation !== undefined })
		for (let entity = 0; entity < ENTITIES.count(system); entity++) {
			const ref = { system, entity }
			const settleable = DEPOSITS.isHabitable(ref) || (marginal && DEPOSITS.isMarginal(ref))
			if (settleable) DEPOSITS.fillSettled({ ...ref, amounts })
			else {
				DEPOSITS.fill({ ...ref, amounts })
				for (let resource = 0; resource < KINDS; resource++) stations[index * KINDS + resource]! += amounts[resource]!
				continue
			}
			const { worlds, row } = ENTITIES.rowOf(ref)
			const found = CLIMATES.indexOf(DEPOSITS.settledSite(ref))
			if (nation !== undefined && worlds.ecology[row] === BIOSPHERE.HOMEWORLD) {
				homeClimate[nation] = found
				homeScore[nation] = SURVEY.habitability(ref)
				continue
			}
			size.push(worlds.size[row]!)
			score.push(SURVEY.habitability(ref))
			systemOf.push(index)
			climate.push(found)
			primitive.push(Number(NATIVES.kindOf(ref) === NATIVES.PRIMITIVES))
			for (const amount of amounts) deposits.push(amount)
		}
		worldOffset[index + 1] = size.length
	}
	return {
		stations,
		worldOffset,
		size: Uint8Array.from(size),
		score: Uint8Array.from(score),
		system: Int32Array.from(systemOf),
		climate: Uint8Array.from(climate),
		primitive: Uint8Array.from(primitive),
		deposits: Uint8Array.from(deposits),
		homeClimate,
		homeScore,
	}
}

export const PROSPECTS = { KINDS, of }
