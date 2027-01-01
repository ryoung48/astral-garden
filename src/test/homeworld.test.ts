import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { MAKEUP } from "@/model/climate/makeup"
import { HABITABILITY } from "@/model/habitability"
import { SPECTRUM } from "@/model/star/spectrum"
import { SYSTEM } from "@/model/system"
import { HOMEWORLD } from "@/model/system/homeworld"
import { SYSTEM_STARS } from "@/model/system/stars"
import { SYSTEM_STATS } from "@/model/system/stats"
import { SURVEY } from "@/model/system/survey"

const seed = "homeworlds"
const capitals = Array.from({ length: 500 }, (_, system) => SYSTEM.generate({ seed, system, capital: true }))

test("every capital has one settled, Sun-like star", () => {
	for (const { stars } of capitals) {
		expect(stars.count).toBe(1)
		expect(stars.luminosityClass[0]).toBe(SPECTRUM.V)
		expect(stars.spectral[0]).toBeGreaterThanOrEqual(SPECTRUM.F)
		expect(stars.spectral[0]).toBeLessThanOrEqual(SPECTRUM.K)
		expect(stars.age[0]).toBeGreaterThanOrEqual(3)
		expect(stars.age[0]).toBeLessThanOrEqual(8)
	}
})

test("every capital has exactly one homeworld, a mild garden world with clean air and seas", () => {
	for (const system of capitals) {
		const { ecology, life } = system.bodies
		const body = HOMEWORLD.bodyOf(system)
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
		expect(BIOSPHERE.isTemperate(setting.kelvin)).toBe(true)
		expect(SYSTEM_STATS.kind(ref)).toBe("Tectonic homeworld")
	}
})

test("a capital's stars match on the map and in its system, and other systems have no homeworld", () => {
	for (let system = 0; system < 200; system++) {
		expect(SYSTEM_STARS.roll({ seed, system, capital: true })).toEqual(capitals[system]!.stars)
		expect(HOMEWORLD.bodyOf(SYSTEM.generate({ seed, system }))).toBe(-1)
	}
})
