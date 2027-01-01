import type { RankedParams } from "@/model/nation/types"

const POWER_PER_SYSTEM = 1

function power(held: number): number {
	return held * POWER_PER_SYSTEM
}

function name(nation: number): string {
	return `Nation ${nation + 1}`
}

function ranked({ held, limit }: RankedParams): number[] {
	return Array.from(held.keys())
		.sort((a, b) => held[b]! - held[a]! || a - b)
		.slice(0, limit)
}

export const NATION = { POWER_PER_SYSTEM, power, name, ranked }
