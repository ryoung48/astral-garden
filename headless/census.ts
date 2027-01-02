import { HABITABILITY } from "@/model/habitability"
import { PLANET } from "@/model/planet"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import { ROOM } from "@/model/system/room"
import { SURVEY } from "@/model/system/survey"
import { SPAN } from "@/shared/span"
import type { Task } from "./types"

type Job = { seed: string; first: number; count: number }
type Census = { types: Uint32Array; ranks: Uint32Array }

const PART_SIZE = 512

function jobs({ seed = "starreach", systems = "10000" }: Record<string, string>): Job[] {
	return SPAN.split({ total: Number(systems), size: PART_SIZE }).map((span) => ({ seed, ...span }))
}

function run({ seed, first, count }: Job): Census {
	const types = new Uint32Array(PLANET.TYPES.length)
	const ranks = new Uint32Array(HABITABILITY.LABELS.length)
	const room = ROOM.create()
	for (let index = first; index < first + count; index++) {
		const system = SYSTEM.generate({ seed, system: index, room })
		for (let entity = system.stars.count; entity < ENTITIES.count(system); entity++) {
			const ref = { system, entity }
			if (ENTITIES.isBelt(ref)) continue
			const { worlds, row } = ENTITIES.rowOf(ref)
			types[worlds.type[row]!]!++
			ranks[HABITABILITY.rank(HABITABILITY.score(SURVEY.setting(ref)))]!++
		}
	}
	return { types, ranks }
}

function _table({ labels, columns }: { labels: readonly string[]; columns: Uint32Array[] }): string {
	return labels.map((label, row) => `${label.padEnd(24)}${columns.reduce((sum, column) => sum + column[row]!, 0)}`).join("\n")
}

function report(parts: Census[]): string {
	return [
		_table({ labels: PLANET.TYPES, columns: parts.map(({ types }) => types) }),
		_table({ labels: HABITABILITY.LABELS, columns: parts.map(({ ranks }) => ranks) }),
	].join("\n\n")
}

export const TASK: Task<Job, Census> = { jobs, run, report }
