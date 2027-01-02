import { expect, test } from "vitest"
import { MOON } from "@/model/moon"
import { PLANET } from "@/model/planet"
import { FACETS } from "@/model/search/facets"
import { SYSTEM } from "@/model/system"
import { TIDES } from "@/model/tides"

const SYSTEMS = 2500
const systems = Array.from({ length: SYSTEMS }, (_, system) => SYSTEM.generate({ seed: "twins", system }))
const twins = systems.flatMap((system) => {
	const { bodies, moons } = system
	return Array.from({ length: moons.count }, (_, moon) => ({ system, moon, body: moons.body[moon]! })).filter(({ moon, body }) =>
		MOON.isTwin({
			parent: { mass: bodies.mass[body]!, diameter: bodies.diameter[body]! },
			moon: { mass: moons.mass[moon]!, diameter: moons.diameter[moon]! },
		}),
	)
})

test("twins are rare but do happen, and never around gas giants", () => {
	expect(twins.length).toBeGreaterThan(0)
	expect(twins.length).toBeLessThan(SYSTEMS / 50)
	for (const { system, body } of twins) expect(system.bodies.kind[body]).not.toBe(PLANET.JOVIAN)
})

test("a twin never outweighs or outgrows its planet, and both always face each other", () => {
	for (const { system, moon, body } of twins) {
		const { bodies, moons } = system
		expect(moons.diameter[moon]).toBeLessThanOrEqual(bodies.diameter[body]!)
		expect(moons.mass[moon]).toBeLessThanOrEqual(bodies.mass[body]!)
		expect([bodies.lock[body], moons.lock[moon]]).toEqual([TIDES.MOON, TIDES.PLANET])
		expect(bodies.day[body]).toBeCloseTo(moons.days[moon]! * 24, 2)
		expect(moons.day[moon]).toBe(bodies.day[body])
	}
})

test("the twin filter marks both worlds of a pair", () => {
	const { id } = FACETS.find({ text: "twin" })[0]!
	const { system, moon, body } = twins[0]!
	const { stars, bodies, moons } = system
	const words = new Uint32Array(FACETS.WORDS * (stars.count + bodies.count + moons.count))
	const marked = Array.from({ length: words.length / FACETS.WORDS }, (_, entity) => entity).filter((entity) => {
		FACETS.write({ system, entity, score: 0, words, row: entity })
		return FACETS.has({ picks: words.subarray(entity * FACETS.WORDS, (entity + 1) * FACETS.WORDS), option: id })
	})
	expect(marked).toContain(stars.count + body)
	expect(marked).toContain(stars.count + bodies.count + moon)
})
