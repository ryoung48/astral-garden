import { expect, test } from "vitest"
import { BIOSPHERE } from "@/model/biosphere"
import { COLLISION } from "@/model/collision"
import { HABITABILITY } from "@/model/habitability"
import { PLANET } from "@/model/planet"
import { FACETS } from "@/model/search/facets"
import { SEISMOLOGY } from "@/model/seismology"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import { SURVEY } from "@/model/system/survey"
import { SYSTEMS } from "@/test/systems"
import { SURFACES } from "@/ui/art/surfaces"

const SAMPLES = 100_000
const planets = SYSTEMS.first({ seed: "collisions", count: 1500 }).flatMap((system) =>
	Array.from({ length: system.bodies.count }, (_, body) => ({ system, entity: system.stars.count + body })).filter((ref) => !ENTITIES.isBelt(ref)),
)
const collided = planets.flatMap((ref) => {
	const collision = ENTITIES.collisionOf(ref)
	return collision ? [{ ref, collision, world: ENTITIES.worldOf(ref) }] : []
})

const happens = (change: { type?: number; sapient?: boolean }) =>
	Array.from({ length: SAMPLES }, (_, i) => i).filter((i) =>
		COLLISION.happens({ type: PLANET.type("arid"), sapient: false, mass: 0.5 + i * 1e-5, diameter: 9000 + i * 0.01, ...change }),
	).length

test("about one rocky planet in a thousand is caught colliding", () => {
	expect(happens({}) / SAMPLES).toBeGreaterThan(0.0006)
	expect(happens({}) / SAMPLES).toBeLessThan(0.0014)
})

test("gas giants, burnt worlds and sapient worlds never collide", () => {
	for (const type of ["jovian", "helian", "stygian", "proto-terrestrial"] as const) expect(happens({ type: PLANET.type(type) })).toBe(0)
	expect(happens({ sapient: true })).toBe(0)
	for (const { ref } of collided) expect(ref.system.bodies.life[ENTITIES.bodyOf(ref)]).toBeLessThan(BIOSPHERE.SAPIENCE)
})

test("the other planet is smaller, overlaps the first and never changes", () => {
	expect(collided.length).toBeGreaterThan(0)
	for (const { ref, collision, world } of collided) {
		const { partner, size, apart } = collision
		expect(ENTITIES.collisionOf(ref)).toEqual(collision)
		expect(partner.diameter).toBeLessThan(world.diameter)
		expect(partner.mass).toBeLessThan(world.mass)
		expect(apart).toBeLessThan(1 + size)
		expect(apart).toBeGreaterThan(1)
		expect(ENTITIES.ringsOf(ref)).toBeNull()
	}
})

test("both planets can be drawn", () => {
	for (const { collision } of collided) {
		const { other, reach } = SURFACES.impact({ collision, light: 0, radius: 10 })
		expect([...Object.values(other.dials), other.air?.depth ?? 0].every(Number.isFinite)).toBe(true)
		expect(reach).toBeGreaterThan((1 + collision.apart + collision.size) / 2)
	}
})

test("only collided planets say so in Details and in search", () => {
	const { id } = FACETS.find({ text: "collided" })[0]!
	const plain = planets.filter((ref) => !ENTITIES.collisionOf(ref)).slice(0, 200)
	for (const ref of [...plain, ...collided.map(({ ref }) => ref)]) {
		const words = new Uint32Array(FACETS.WORDS)
		FACETS.write({ ...ref, score: 0, words, row: 0 })
		const expected = ENTITIES.collisionOf(ref) !== null
		expect(FACETS.has({ picks: words, option: id })).toBe(expected)
		expect(SYSTEM_STATS.entity({ ...ref, within: "Test" }).some(({ label }) => label === "Collision")).toBe(expected)
	}
})

test("a collision shakes the planet to the extreme and leaves it hostile", () => {
	for (const { ref } of collided) {
		const { impact, stress, regime } = SURVEY.quakes(ref)
		expect(impact).toBeGreaterThanOrEqual(500)
		expect(stress).toBeGreaterThanOrEqual(impact)
		expect(regime).toBe(SEISMOLOGY.EXTREME)
		expect(HABITABILITY.label(HABITABILITY.score(SURVEY.setting(ref)))).toBe("hostile")
		const quakes = SYSTEM_STATS.entity({ ...ref, within: "Test" }).find(({ label }) => label === "Seismology")!
		expect(quakes.inputs.some(({ label }) => label === "Collision with another planet")).toBe(true)
	}
	const calm = planets.filter((ref) => !ENTITIES.collisionOf(ref)).slice(0, 200)
	expect(calm.every((ref) => SURVEY.quakes(ref).impact === 0)).toBe(true)
})
