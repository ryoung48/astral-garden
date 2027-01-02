import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { GEOLOGY } from "@/model/geology"
import { HABITABILITY } from "@/model/habitability"
import { PLANET } from "@/model/planet"
import { SEISMOLOGY } from "@/model/seismology"
import { SPECTRUM } from "@/model/star/spectrum"
import { ENTITIES } from "@/model/system/entities"
import { SURVEY } from "@/model/system/survey"
import { TIDES } from "@/model/tides"
import { DICE } from "@/shared/dice"
import { SYSTEMS } from "@/test/systems"

const seed = "starreach"
const worlds = SYSTEMS.first({ seed, count: 1000 }).flatMap((system) =>
	Array.from({ length: ENTITIES.count(system) }, (_, entity) => ({ system, entity })).filter((ref) => !ENTITIES.isStar(ref) && !ENTITIES.isBelt(ref)),
)
const EARTH = {
	size: 8,
	air: ATMOSPHERE.BREATHABLE,
	thickness: 3,
	hazards: 0,
	liquid: 7,
	kelvin: 288,
	hottest: 300,
	coldest: 270,
	gravity: 1,
	facesStar: false,
	stress: 25,
	surge: 0.8,
	bombarded: false,
	colliding: false,
}

test("Earth is a garden world and airless or scorching versions are not", () => {
	expect(HABITABILITY.label(HABITABILITY.score(EARTH))).toBe("garden world")
	expect(HABITABILITY.score({ ...EARTH, air: ATMOSPHERE.VACUUM, thickness: 0 })).toBeLessThan(4)
	expect(HABITABILITY.score({ ...EARTH, kelvin: 400, hottest: 420, coldest: 380 })).toBeLessThan(5)
})

test("each air hazard costs habitability, and only in breathable air", () => {
	const clean = HABITABILITY.score(EARTH)
	const costs = ATMOSPHERE.HAZARDS.map((_, hazard) => clean - HABITABILITY.score({ ...EARTH, hazards: 1 << hazard }))
	expect(costs).toEqual([3, 1, 3, 3, 2, 1, 2, 4])
	expect(HABITABILITY.score({ ...EARTH, hazards: ATMOSPHERE.GAS_MIX | ATMOSPHERE.SULPHUR })).toBe(clean - 5)
	const exotic = { ...EARTH, air: ATMOSPHERE.EXOTIC }
	expect(HABITABILITY.score({ ...exotic, hazards: ATMOSPHERE.GAS_MIX })).toBe(HABITABILITY.score(exotic))
})

test("the Moon raises Earth's tide by about a third of a meter", () => {
	const meters = TIDES.surge({ mass: 1, diameter: PLANET.EARTH_KM, raiserMass: 0.0123, distance: 384_400 })
	expect(meters).toBeGreaterThan(0.3)
	expect(meters).toBeLessThan(0.4)
})

test("odds of a two-dice roll run from certain to impossible", () => {
	expect(DICE.odds(2)).toBe(1)
	expect(DICE.odds(7)).toBeCloseTo(21 / 36)
	expect(DICE.odds(12)).toBeCloseTo(1 / 36)
	expect(DICE.odds(13)).toBe(0)
	expect(DICE.odds(-40)).toBe(1)
})

test("land and sea pieces add up to each world's land and sea", () => {
	let broken = 0
	for (const ref of worlds) {
		const { water } = ENTITIES.worldOf(ref)
		const { land, sea } = SURVEY.continents(ref)
		if (Math.abs(land.major + land.minor + land.small - (1 - water)) > 1e-6) broken++
		if (Math.abs(sea.major + sea.minor + sea.small - water) > 1e-6) broken++
		if (land.major > 0 !== land.majorCount > 0 || sea.major > 0 !== sea.majorCount > 0) broken++
	}
	expect(broken).toBe(0)
})

test("only worlds with solid ground have a crust, and every crust turns up", () => {
	const seen = new Set<number>()
	let wrong = 0
	for (const ref of worlds) {
		const { crust, residual, flexing, surge, impact, tides, stress } = SURVEY.quakes(ref)
		const { kind } = ENTITIES.worldOf(ref)
		if ((crust !== SEISMOLOGY.NONE) !== (kind === PLANET.DWARF || kind === PLANET.TERRESTRIAL)) wrong++
		if (flexing < 0 || surge < 0 || Math.abs((residual + flexing + surge + impact) / (stress || 1) - Math.sign(stress)) > 1e-6) wrong++
		if (tides.some(({ entity }) => entity === ref.entity)) wrong++
		seen.add(crust)
	}
	expect(wrong).toBe(0)
	expect(seen.size).toBe(SEISMOLOGY.CRUSTS.length + 1)
})

test("strong seismic activity warms worlds and melts small ones", () => {
	let wrong = 0
	let heated = 0
	for (const ref of worlds) {
		const { kind, type, surface, kelvin } = ENTITIES.worldOf(ref)
		const { stress, impact } = SURVEY.quakes(ref)
		if (kind === PLANET.JOVIAN || stress - impact < 500) continue
		heated++
		if (surface < 499) wrong++
		if (kind === PLANET.DWARF && stress > 1001 && type !== PLANET.MELTBALL) wrong++
		if (!Number.isFinite(surface + kelvin)) wrong++
	}
	expect(heated).toBeGreaterThan(0)
	expect(wrong).toBe(0)
})

test("carbon worlds are rare, never breathable and never around hot young stars", () => {
	const rocky = worlds.filter(
		(ref) => !ENTITIES.isAsteroid(ref) && ["mostly rock", "rock and metal", "carbon"].includes(PLANET.MATERIALS[ENTITIES.worldOf(ref).material]!),
	)
	const carbon = rocky.filter((ref) => ENTITIES.worldOf(ref).material === PLANET.CARBON)
	expect(carbon.length / rocky.length).toBeGreaterThan(0.004)
	expect(carbon.length / rocky.length).toBeLessThan(0.02)
	expect(carbon.some((ref) => ENTITIES.worldOf(ref).air === ATMOSPHERE.BREATHABLE)).toBe(false)
	expect(carbon.some(({ system: { stars } }) => stars.count === 1 && stars.spectral[0]! < SPECTRUM.F)).toBe(false)
})

test("good worlds exist but are rare", () => {
	const scores = worlds.map((ref) => HABITABILITY.score(SURVEY.setting(ref)))
	expect(scores.every((score) => score >= 0 && score <= 12)).toBe(true)
	const good = scores.filter((score) => score > 6).length / scores.length
	expect(good).toBeGreaterThan(0)
	expect(good).toBeLessThan(0.02)
})

test("the details explain the same life, heat and tides that the generator rolled", () => {
	let wrong = 0
	let checked = 0
	for (const ref of worlds) {
		const { worlds: table, row } = ENTITIES.rowOf(ref)
		const at = (column: ArrayLike<number>) => column[row]!
		const { residual, flexing, tides, surge } = SURVEY.quakes(ref)
		const raised = tides.reduce((sum, { meters }) => sum + meters, 0)
		if (at(table.kind) !== PLANET.JOVIAN && Math.abs(raised - surge) > 0.01 * Math.max(0.01, surge)) wrong++
		if (!ENTITIES.isMoon(ref) && at(table.kind) !== PLANET.JOVIAN && flexing > 0) wrong++
		if (residual < 0) wrong++
		const age = ENTITIES.sunOf(ref).age
		const habitat = { age, air: at(table.air), thickness: at(table.thickness), hazards: at(table.hazards), liquid: at(table.liquid) }
		const warmth = { kelvin: at(table.kelvin), hottest: at(table.hottest), coldest: at(table.coldest) }
		const quiet = at(table.type) === PLANET.type("rockball") || at(table.type) === PLANET.type("geo-cyclic")
		if (ENTITIES.isMoon(ref) && quiet && GEOLOGY.isKneaded({ stress: at(table.heat) + surge, residual })) wrong++
		const points = at(table.luck) + BIOSPHERE.modifiers({ ...habitat, ...warmth }).reduce((sum, modifier) => sum + modifier, 0)
		if (age < 0.1 || points < 2 || points > 8 || at(table.ecology) === BIOSPHERE.ENGINEERED || at(table.ecology) === BIOSPHERE.HOMEWORLD) continue
		const suffocated = at(table.life) === 0 && at(table.air) === ATMOSPHERE.EXOTIC
		if (suffocated) continue
		checked++
		if (at(table.life) !== points) wrong++
	}
	expect(wrong).toBe(0)
	expect(checked).toBeGreaterThan(50)
})
