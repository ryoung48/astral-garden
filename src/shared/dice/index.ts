import type { DiceParams } from "@/shared/dice/types"
import type { Rng } from "@/shared/random/types"

function roll({ rng, count, sides }: DiceParams): number {
	let total = 0
	for (let die = 0; die < count; die++) total += rng.randint({ min: 1, max: sides })
	return total
}

function one(rng: Rng): number {
	return roll({ rng, count: 1, sides: 6 })
}

function two(rng: Rng): number {
	return roll({ rng, count: 2, sides: 6 })
}

export const DICE = { roll, one, two }
