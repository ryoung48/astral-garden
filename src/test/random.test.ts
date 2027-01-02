import { expect, test } from "vitest"
import { RANDOM } from "@/shared/random"

test("a stream's functions work on their own", () => {
	const { random, uniform, randint, weighted, choice, shuffle } = RANDOM.create(7)
	const whole = RANDOM.create(7)
	const range = { min: 1, max: 6 }
	const values = Int32Array.of(4, 5, 6)
	const weights = Float64Array.of(1, 2, 3)
	expect([random(), uniform(range), randint(range), weighted(weights), choice(values), shuffle(values)]).toEqual([
		whole.random(),
		whole.uniform(range),
		whole.randint(range),
		whole.weighted(weights),
		whole.choice(values),
		whole.shuffle(values),
	])
})
