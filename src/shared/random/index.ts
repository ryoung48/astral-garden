import type { Range, Rng } from "@/shared/random/types"

function seedToNumber(seed: string): number {
	const normalized = seed.includes(":") ? "" : seed.trim().toLowerCase()
	if (/^[0-9a-z]+$/.test(normalized)) {
		const parsed = Number.parseInt(normalized, 36)
		if (Number.isFinite(parsed) && parsed !== 0) return parsed
	}
	let hash = 2166136261
	for (let i = 0; i < seed.length; i++) {
		hash ^= seed.charCodeAt(i)
		hash = Math.imul(hash, 16777619)
	}
	return Math.abs(hash) || 1
}

class Stream implements Rng {
	private state: number

	constructor(seed: number) {
		this.state = (Math.abs(Math.floor(seed * 9301 + 49297)) % 2147483646) + 1
	}

	random(): number {
		const product = this.state * 16807
		this.state = product - Math.floor(product / 2147483647) * 2147483647
		return (this.state - 1) / 2147483646
	}

	uniform({ min, max }: Range): number {
		return this.random() * (max - min) + min
	}

	randint({ min, max }: Range): number {
		return min + Math.floor(this.random() * (max - min + 1))
	}

	weighted(weights: Float64Array): number {
		let total = 0
		for (let i = 0; i < weights.length; i++) total += weights[i]!
		let roll = this.random() * total
		for (let i = 0; i < weights.length; i++) {
			roll -= weights[i]!
			if (roll <= 0) return i
		}
		return weights.length - 1
	}

	choice(values: Int32Array): number {
		return values[this.randint({ min: 0, max: Math.max(0, values.length - 1) })]!
	}

	shuffle(values: Int32Array): Int32Array {
		const result = values.slice()
		for (let i = result.length - 1; i > 0; i--) {
			const j = this.randint({ min: 0, max: i })
			const held = result[i]!
			result[i] = result[j]!
			result[j] = held
		}
		return result
	}
}

function create(seed: number): Rng {
	return new Stream(seed)
}

export const RANDOM = { seedToNumber, create }
