import { SYSTEM } from "@/model/system"
import { DEPOSITS } from "@/model/system/deposits"
import { ENTITIES } from "@/model/system/entities"
import { ROOM } from "@/model/system/room"
import { SPAN } from "@/shared/span"
import type { Task } from "./types"

type Job = { seed: string; first: number; count: number }
type Tally = { count: number; sites: Record<string, number>; bodies: Float64Array; amounts: Float64Array; systems: Float64Array }

const PART_SIZE = 512
const { RESOURCES } = DEPOSITS

function jobs({ seed = "starreach", systems = "10000" }: Record<string, string>): Job[] {
	return SPAN.split({ total: Number(systems), size: PART_SIZE }).map((span) => ({ seed, ...span }))
}

function run({ seed, first, count }: Job): Tally {
	const tally = { count, sites: {} as Record<string, number>, bodies: _zeros(), amounts: _zeros(), systems: _zeros() }
	const room = ROOM.create()
	const held = new Uint8Array(RESOURCES.length)
	const inSystem = new Uint16Array(RESOURCES.length)
	for (let index = first; index < first + count; index++) {
		const system = SYSTEM.generate({ seed, system: index, room })
		inSystem.fill(0)
		for (let entity = 0; entity < ENTITIES.count(system); entity++) {
			const site = DEPOSITS.site({ system, entity })
			tally.sites[site] = (tally.sites[site] ?? 0) + 1
			DEPOSITS.fill({ system, entity, amounts: held })
			for (let resource = 0; resource < held.length; resource++) {
				inSystem[resource]! += held[resource]!
				tally.bodies[resource]! += Number(held[resource]! > 0)
			}
		}
		for (let resource = 0; resource < held.length; resource++) {
			tally.amounts[resource]! += inSystem[resource]!
			tally.systems[resource]! += Number(inSystem[resource]! > 0)
		}
	}
	return tally
}

function _zeros(): Float64Array {
	return new Float64Array(RESOURCES.length)
}

function report(parts: Tally[]): string {
	const count = parts.reduce((sum, part) => sum + part.count, 0)
	const sum = (of: (part: Tally) => number) => parts.reduce((total, part) => total + of(part), 0)
	const sites = [...new Set(parts.flatMap((part) => Object.keys(part.sites)))]
	return [
		...sites.map((site) => `${site.padEnd(24)}${(sum((part) => part.sites[site] ?? 0) / count).toFixed(3)} per system`),
		"",
		"resource                in systems  amount per system  bodies per system",
		...RESOURCES.map((id, resource) => {
			const share = `${((100 * sum(({ systems }) => systems[resource]!)) / count).toFixed(1)}%`
			const amount = (sum(({ amounts }) => amounts[resource]!) / count).toFixed(3)
			const bodies = (sum((part) => part.bodies[resource]!) / count).toFixed(3)
			return `${id.padEnd(24)}${share.padEnd(12)}${amount.padEnd(19)}${bodies}`
		}),
	].join("\n")
}

export const TASK: Task<Job, Tally> = { jobs, run, report }
