import { CLAIM } from "@/model/claim"

const POWER_PER_SYSTEM = 1

function power(held: number): number {
	return held * POWER_PER_SYSTEM
}

function name(nation: number): string {
	return `Nation ${nation + 1}`
}

function owner(nation: number): string {
	return nation === CLAIM.NONE ? "Unclaimed" : name(nation)
}

function ranked(held: Uint32Array): Uint32Array {
	return Uint32Array.from(held.keys()).sort((a, b) => held[b]! - held[a]! || a - b)
}

export const NATION = { POWER_PER_SYSTEM, power, name, owner, ranked }
