import { SYSTEM } from "@/model/system"
import type { System } from "@/model/system/types"

const built = new Map<string, System[]>()

function first({ seed, count }: { seed: string; count: number }): System[] {
	const systems = built.get(seed) ?? []
	built.set(seed, systems)
	while (systems.length < count) systems.push(SYSTEM.generate({ seed, system: systems.length }))
	return systems.slice(0, count)
}

export const SYSTEMS = { first }
