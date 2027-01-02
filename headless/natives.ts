import { BIOSPHERE } from "@/model/biosphere"
import { HABITABILITY } from "@/model/habitability"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import { ROOM } from "@/model/system/room"
import { SURVEY } from "@/model/system/survey"
import { SPAN } from "@/shared/span"
import type { Task } from "./types"

type Job = { seed: string; first: number; count: number }
type Census = { stages: Uint32Array; able: number; livable: number; count: number }

const PART_SIZE = 512
const ROWS = ["pre-sapient", "pre-sapient ruins", "primitive", "primitive ruins"]
const COLUMNS = HABITABILITY.LABELS.length
const LIVABLE = HABITABILITY.LABELS.indexOf("habitable in places")

function jobs({ seed = "starreach", systems = "10000" }: Record<string, string>): Job[] {
	return SPAN.split({ total: Number(systems), size: PART_SIZE }).map((span) => ({ seed, ...span }))
}

function run({ seed, first, count }: Job): Census {
	const stages = new Uint32Array(ROWS.length * COLUMNS)
	const room = ROOM.create()
	let able = 0
	let livable = 0
	for (let index = first; index < first + count; index++) {
		const system = SYSTEM.generate({ seed, system: index, room })
		let fit = false
		for (let entity = system.stars.count; entity < ENTITIES.count(system); entity++) {
			const ref = { system, entity }
			if (ENTITIES.isBelt(ref)) continue
			const { worlds, row } = ENTITIES.rowOf(ref)
			const rank = HABITABILITY.rank(SURVEY.habitability(ref))
			if (rank >= LIVABLE) {
				fit = true
				livable++
			}
			const stage = worlds.life[row]! - BIOSPHERE.NEAR_SAPIENCE
			if (stage >= 0) stages[(stage * 2 + Number(worlds.ecology[row] === BIOSPHERE.REMNANTS)) * COLUMNS + rank]!++
		}
		able += Number(fit)
	}
	return { stages, able, livable, count }
}

function report(parts: Census[]): string {
	const sum = (of: (part: Census) => number) => parts.reduce((total, part) => total + of(part), 0)
	const rate = (found: number) => `${((1000 * found) / sum(({ count }) => count)).toFixed(1)} per 1,000 systems`
	return [
		...ROWS.map((label, row) => {
			const ranks = HABITABILITY.LABELS.map((_, column) => sum(({ stages }) => stages[row * COLUMNS + column]!))
			const split = HABITABILITY.LABELS.map((rank, column) => `${rank} ${ranks[column]}`).join(", ")
			return `${label.padEnd(20)}${rate(ranks.reduce((total, found) => total + found, 0))} (${split})`
		}),
		`systems with a world habitable in places or better: ${rate(sum(({ able }) => able))}`,
		`worlds habitable in places or better: ${rate(sum(({ livable }) => livable))}`,
	].join("\n")
}

export const TASK: Task<Job, Census> = { jobs, run, report }
