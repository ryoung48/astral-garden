import { expect, test } from "vitest"
import { PLANET } from "@/model/planet"
import { BELTS } from "@/model/system/belts"
import { DEPOSITS } from "@/model/system/deposits"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import { SYSTEMS } from "@/test/systems"

const systems = SYSTEMS.first({ seed: "deposits", count: 3000 })
const belts = systems.flatMap((system) =>
	Array.from({ length: ENTITIES.count(system) }, (_, entity) => ({ system, entity }))
		.filter(ENTITIES.isBelt)
		.map((ref) => {
			const belt = ENTITIES.beltOf(ref)
			const asteroids = ENTITIES.sharersOf(ref).map((entity) => ({ system, entity }))
			return { ref, belt, asteroids, icy: BELTS.isIcy({ belts: system.belts, belt }) }
		}),
)
const meanCount = (group: typeof belts) => group.reduce((sum, { asteroids }) => sum + asteroids.length, 0) / group.length

test("rocky belts hold 1 to 6 asteroids, about 3, and icy belts 2 to 6, about 4", () => {
	const icy = belts.filter((belt) => belt.icy)
	const rocky = belts.filter((belt) => !belt.icy)
	expect([...new Set(rocky.map(({ asteroids }) => asteroids.length))].sort()).toEqual([1, 2, 3, 4, 5, 6])
	expect([...new Set(icy.map(({ asteroids }) => asteroids.length))].sort()).toEqual([2, 3, 4, 5, 6])
	expect(meanCount(rocky)).toBeCloseTo(3.2, 0)
	expect(meanCount(icy)).toBeCloseTo(4.3, 0)
})

test("asteroids are small and orbit inside their belt, and only asteroids do", () => {
	let broken = 0
	for (const { ref, belt, asteroids } of belts) {
		const { bodies, belts: rows } = ref.system
		for (const asteroid of asteroids) {
			const body = ENTITIES.bodyOf(asteroid)
			if (!ENTITIES.isAsteroid(asteroid) || bodies.size[body] !== 0 || bodies.diameter[body]! > 800 || !(bodies.mass[body]! > 0)) broken++
			if (bodies.axis[body]! < rows.inner[belt]! || bodies.axis[body]! > rows.outer[belt]!) broken++
			if (!["asteroid", "meltball"].includes(PLANET.TYPES[bodies.type[body]!]!)) broken++
		}
	}
	expect(broken).toBe(0)
})

test("asteroids are made of what their belt is made of", () => {
	const shares = { [PLANET.METAL]: "metal", [PLANET.ROCK]: "stone", [PLANET.CARBON]: "carbon", [PLANET.ICE]: "ice" } as const
	for (const { ref, belt, asteroids } of belts) {
		for (const asteroid of asteroids) {
			const material = ref.system.bodies.material[ENTITIES.bodyOf(asteroid)] as keyof typeof shares
			if (material === PLANET.CARBON && ref.system.belts.stone[belt]! > 0) continue
			expect(ref.system.belts[shares[material]][belt]).toBeGreaterThan(0)
		}
	}
})

test("a belt holds nothing of its own and its details add up its asteroids", () => {
	let rich = 0
	for (const { ref, asteroids } of belts.slice(0, 400)) {
		expect(Math.max(...DEPOSITS.of(ref))).toBe(0)
		const total = asteroids.flatMap((asteroid) => [...DEPOSITS.of(asteroid)]).reduce((sum, amount) => sum + amount, 0)
		const { inputs } = SYSTEM_STATS.entity({ ...ref, within: "AG 000-00" }).find(({ label }) => label === "Resources")!
		const shown = inputs.filter(({ tint }) => tint).reduce((sum, { value }) => sum + Number(value), 0)
		expect(shown).toBe(total)
		expect(inputs.find(({ label }) => label === "Asteroids")!.value).toBe(String(asteroids.length))
		if (total > 0) rich++
	}
	expect(rich).toBeGreaterThan(0)
})

test("the overview counts asteroids apart from planets", () => {
	for (const system of systems.slice(0, 300)) {
		const asteroids = Array.from({ length: ENTITIES.count(system) }, (_, entity) => ({ system, entity })).filter(ENTITIES.isAsteroid).length
		const stats = SYSTEM_STATS.overview(system)
		expect(Number(stats.find(({ label }) => label === "Planets")!.value)).toBe(system.bodies.count - system.belts.count - asteroids)
	}
})
