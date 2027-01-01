const POWER_PER_SYSTEM = 1

function power(held: number): number {
	return held * POWER_PER_SYSTEM
}

function ranked(held: Uint32Array): Uint32Array {
	return Uint32Array.from(held.keys()).sort((a, b) => held[b]! - held[a]! || a - b)
}

export const NATION = { POWER_PER_SYSTEM, power, ranked }
