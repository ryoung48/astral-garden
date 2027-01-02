import type { Range, Rng } from "@/shared/random/types"

function hash(text: string): number {
	let held = 2166136261
	for (let i = 0; i < text.length; i++) held = Math.imul(held ^ text.charCodeAt(i), 16777619)
	return held >>> 0
}

function seedToNumber(seed: string): number {
	const normalized = seed.includes(":") ? "" : seed.trim().toLowerCase()
	if (/^[0-9a-z]+$/.test(normalized)) {
		const parsed = Number.parseInt(normalized, 36)
		if (Number.isFinite(parsed) && parsed !== 0) return parsed
	}
	return Math.abs(hash(seed) | 0) || 1
}

function create(seed: number): Rng {
	let state = (Math.abs(Math.floor(seed * 9301 + 49297)) % 2147483646) + 1
	const random = () => {
		const product = state * 16807
		state = product - Math.floor(product / 2147483647) * 2147483647
		return (state - 1) / 2147483646
	}
	const uniform = ({ min, max }: Range) => random() * (max - min) + min
	const randint = ({ min, max }: Range) => min + Math.floor(random() * (max - min + 1))
	const weighted = (weights: Float64Array) => {
		let roll = random() * weights.reduce((sum, weight) => sum + weight, 0)
		for (let i = 0; i < weights.length; i++) {
			roll -= weights[i]!
			if (roll <= 0) return i
		}
		return weights.length - 1
	}
	const choice = (values: Int32Array) => values[randint({ min: 0, max: Math.max(0, values.length - 1) })]!
	const shuffle = (values: Int32Array) => {
		const result = values.slice()
		for (let i = result.length - 1; i > 0; i--) {
			const j = randint({ min: 0, max: i })
			const held = result[i]!
			result[i] = result[j]!
			result[j] = held
		}
		return result
	}
	return { random, uniform, randint, weighted, choice, shuffle }
}

export const RANDOM = { hash, seedToNumber, create }
