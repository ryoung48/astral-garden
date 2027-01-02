import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { MAKEUP } from "@/model/climate/makeup"
import { HABITABILITY } from "@/model/habitability"
import { SPECTRUM } from "@/model/star/spectrum"
import { SYSTEM_STATS } from "@/model/system/stats"
import { SURVEY } from "@/model/system/survey"
import type { System } from "@/model/system/types"
import { GPU_TEST } from "@/test/gpu"

const seed = "homeworlds"
const capitals = await GPU_TEST.systems({ seed, systems: GPU_TEST.first(500), homes: GPU_TEST.first(500) })

const bodyOf = ({ bodies }: System) => bodies.ecology.indexOf(BIOSPHERE.HOMEWORLD)

test("every capital has one settled, Sun-like star", () => {
	for (const { stars } of capitals) {
		expect(stars.count).toBe(1)
		expect(stars.luminosityClass[0]).toBe(SPECTRUM.V)
		expect(stars.spectral[0]).toBeGreaterThanOrEqual(SPECTRUM.IDS.indexOf("F"))
		expect(stars.spectral[0]).toBeLessThanOrEqual(SPECTRUM.IDS.indexOf("K"))
		expect(stars.age[0]).toBeGreaterThanOrEqual(3)
		expect(stars.age[0]).toBeLessThanOrEqual(8)
	}
})

test("every capital has exactly one homeworld, a mild garden world with clean air and seas", () => {
	for (const system of capitals) {
		const { ecology, life } = system.bodies
		const body = bodyOf(system)
		const ref = { system, entity: system.stars.count + body }
		const setting = SURVEY.setting(ref)
		expect(ecology.filter((other) => other === BIOSPHERE.HOMEWORLD)).toHaveLength(1)
		expect(life[body]).toBe(BIOSPHERE.SAPIENCE)
		expect(HABITABILITY.label(HABITABILITY.score(setting))).toBe("garden world")
		expect(setting.air).toBe(ATMOSPHERE.BREATHABLE)
		expect(setting.hazards).toBe(0)
		expect(setting.facesStar).toBe(false)
		expect(system.bodies.day[body]).toBeLessThanOrEqual(72)
		expect(setting.liquid).toBeGreaterThanOrEqual(3)
		expect(system.bodies.chemistry[body]).toBe(MAKEUP.WATER)
		expect(setting.kelvin).toBeGreaterThanOrEqual(279)
		expect(setting.kelvin).toBeLessThanOrEqual(303)
		expect(SYSTEM_STATS.kind(ref)).toBe("Tectonic")
	}
})

test("a capital's stars match on the map and in its system, and other systems have no homeworld", async () => {
	const some = GPU_TEST.first(50)
	expect(await GPU_TEST.stars({ seed, systems: some, homes: some })).toEqual(capitals.slice(0, 50).map(({ stars }) => stars))
	for (const system of await GPU_TEST.systems({ seed, systems: some })) expect(bodyOf(system)).toBe(-1)
})
