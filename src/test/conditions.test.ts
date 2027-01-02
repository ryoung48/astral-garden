import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import { PLANET } from "@/model/planet"
import { TIDES } from "@/model/tides"
import { GPU_TEST } from "@/test/gpu"

const seed = "starreach"
const systems = await GPU_TEST.systems({ seed, systems: GPU_TEST.first(2000) })

test("every planet and moon has air, water, warmth and spin within bounds", () => {
	let broken = 0
	for (const { bodies, moons } of systems) {
		for (const worlds of [bodies, moons]) {
			for (let row = 0; row < worlds.count; row++) {
				if (worlds.kind[row] === PLANET.BELT) continue
				const [coldest, kelvin, hottest] = [worlds.coldest[row]!, worlds.kelvin[row]!, worlds.hottest[row]!]
				if (!(coldest > 0 && coldest <= kelvin && kelvin <= hottest && hottest < 50_000)) broken++
				if (!(worlds.day[row]! > 0 && worlds.tilt[row]! >= 0 && worlds.tilt[row]! <= 180)) broken++
				if (!(worlds.water[row]! >= 0 && worlds.water[row]! <= 1 && worlds.pressure[row]! >= 0)) broken++
				if (!(worlds.albedo[row]! > 0 && worlds.albedo[row]! < 1 && worlds.greenhouse[row]! >= 0)) broken++
				if (worlds.size[row]! <= 1 && worlds.air[row]! > ATMOSPHERE.TRACE) broken++
				if (worlds.liquid[row] === MAKEUP.MOLTEN && coldest < 1499) broken++
			}
		}
	}
	expect(broken).toBe(0)
})

test("locked worlds turn once per orbit and day-side types are always locked to their star", () => {
	let broken = 0
	let locked = 0
	for (const { bodies, moons } of systems) {
		for (let body = 0; body < bodies.count; body++) {
			const facing = bodies.lock[body] === TIDES.STAR
			if (facing) locked++
			if (facing && Math.abs(bodies.day[body]! / (bodies.years[body]! * 365.25 * 24) - 1) > 1e-5) broken++
			if (["vesperian", "jani-lithic"].includes(PLANET.TYPES[bodies.type[body]!]!) && !facing) broken++
		}
		for (let moon = 0; moon < moons.count; moon++) {
			if (moons.lock[moon] === TIDES.PLANET && Math.abs(moons.day[moon]! / (moons.days[moon]! * 24) - 1) > 1e-5) broken++
		}
	}
	expect(broken).toBe(0)
	expect(locked).toBeGreaterThan(0)
})

test("breathable air is mostly found on living worlds", () => {
	let living = 0
	let sterile = 0
	let misplaced = 0
	for (const { bodies, moons } of systems) {
		for (const worlds of [bodies, moons]) {
			for (let row = 0; row < worlds.count; row++) {
				const alive = worlds.life[row]! > 0
				if (alive !== worlds.ecology[row]! > BIOSPHERE.NONE) misplaced++
				if (worlds.air[row] !== ATMOSPHERE.BREATHABLE || worlds.thickness[row] === ATMOSPHERE.UNUSUAL) continue
				if (alive) living++
				else sterile++
			}
		}
	}
	expect(misplaced).toBe(0)
	expect(living).toBeGreaterThan(sterile)
})

test("liquids boil at their known temperatures, and later under more pressure", () => {
	expect(CLIMATE.boiling({ chemistry: MAKEUP.WATER, pressure: 1 })).toBeCloseTo(373.15, 1)
	expect(CLIMATE.boiling({ chemistry: MAKEUP.WATER, pressure: 10 })).toBeCloseTo(453, -1)
	expect(CLIMATE.boiling({ chemistry: MAKEUP.METHANE, pressure: 1 })).toBeCloseTo(111.7, 1)
	expect(CLIMATE.boiling({ chemistry: MAKEUP.WATER, pressure: 0.0001 })).toBe(CLIMATE.FREEZING[MAKEUP.WATER])
	expect(CLIMATE.boiling({ chemistry: MAKEUP.AMMONIA, pressure: 5000 })).toBe(405.4)
})

test("no world keeps seas above their boiling point, and ocean types keep their seas", () => {
	const wet = [PLANET.type("oceanic"), PLANET.type("panthalassic"), PLANET.type("tectonic")]
	let boiling = 0
	let dry = 0
	for (const { bodies, moons } of systems) {
		for (const worlds of [bodies, moons]) {
			for (let row = 0; row < worlds.count; row++) {
				if (worlds.kind[row] === PLANET.BELT || worlds.liquid[row]! > MAKEUP.DEEP) continue
				const limit = CLIMATE.boiling({ chemistry: worlds.chemistry[row]!, pressure: worlds.pressure[row]! })
				if (worlds.water[row]! > 0 && worlds.kelvin[row]! > limit + 0.01) boiling++
				if (worlds.water[row] === 0 && wet.includes(worlds.type[row]!)) dry++
			}
		}
	}
	expect(boiling).toBe(0)
	expect(dry).toBe(0)
})
