import { expect, test } from "vitest"
import { BIOSPHERE } from "@/model/biosphere"
import { HABITABILITY } from "@/model/habitability"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import { SURVEY } from "@/model/system/survey"
import type { System } from "@/model/system/types"
import { SYSTEMS } from "@/test/systems"

const seed = "survey"
const COUNT = 3000
const systems = SYSTEMS.first({ seed, count: COUNT })
const capitals = Array.from({ length: 100 }, (_, system) => SYSTEM.generate({ seed, system, capital: true }))

const thinkers = (all: System[]): EntityRef[] =>
	all.flatMap((system) =>
		Array.from({ length: ENTITIES.count(system) - system.stars.count }, (_, at) => ({ system, entity: system.stars.count + at })).filter((ref) => {
			const { worlds, row } = ENTITIES.rowOf(ref)
			return worlds.life[row]! >= BIOSPHERE.NEAR_SAPIENCE
		}),
	)

const living = (stage: number) =>
	thinkers(systems).filter((ref) => {
		const { worlds, row } = ENTITIES.rowOf(ref)
		return worlds.life[row] === stage && worlds.ecology[row] !== BIOSPHERE.REMNANTS
	})

test("no hostile world has sapient or nearly sapient life", () => {
	for (const ref of thinkers([...systems, ...capitals])) expect(HABITABILITY.label(SURVEY.habitability(ref))).not.toBe("hostile")
})

test("primitives and pre-sapients are about as common as in Stellaris", () => {
	const rate = (stage: number) => (1000 * living(stage).length) / COUNT
	expect(rate(BIOSPHERE.SAPIENCE)).toBeGreaterThan(18)
	expect(rate(BIOSPHERE.SAPIENCE)).toBeLessThan(32)
	expect(rate(BIOSPHERE.NEAR_SAPIENCE)).toBeGreaterThan(5)
	expect(rate(BIOSPHERE.NEAR_SAPIENCE)).toBeLessThan(16)
})

test("luck and the world's modifiers add up to every sapient stage", () => {
	for (const ref of living(BIOSPHERE.SAPIENCE)) {
		const { worlds, row } = ENTITIES.rowOf(ref)
		const points = BIOSPHERE.modifiers(SURVEY.habitat(ref)).reduce((sum, modifier) => sum + modifier, worlds.luck[row]!)
		expect(points).toBe(BIOSPHERE.SAPIENCE)
		expect(worlds.luck[row]).toBeLessThanOrEqual(10)
	}
})
