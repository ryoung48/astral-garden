import type { DiceParams } from "@/shared/dice/types"
import type { Rng } from "@/shared/random/types"

const SIDES = 6

function roll({ rng, count, sides }: DiceParams): number {
	let total = 0
	for (let die = 0; die < count; die++) total += rng.randint({ min: 1, max: sides })
	return total
}

function one(rng: Rng): number {
	return roll({ rng, count: 1, sides: SIDES })
}

function two(rng: Rng): number {
	return roll({ rng, count: 2, sides: SIDES })
}

function odds(least: number): number {
	let ways = 0
	for (let first = 1; first <= SIDES; first++) ways += Math.max(0, Math.min(SIDES, SIDES + 1 - (least - first)))
	return ways / (SIDES * SIDES)
}

export const DICE = { roll, one, two, odds }
