import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { PLANET } from "@/model/planet"
import { STAR } from "@/model/star"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STARS } from "@/model/system/stars"
import { YOUTH } from "@/model/youth"

const seed = "starreach"
const ALONE = -1
const young = Array.from({ length: 24000 }, (_, system) => system).flatMap((system) => {
	const stars = SYSTEM_STARS.roll({ seed, system })
	const primary = { stars, star: 0 }
	const sun = { age: stars.age[0]!, protostar: STAR.isProtostar(primary), primordial: STAR.isPrimordial(primary) }
	return YOUTH.isYoung(sun) && stars.count === 1 ? [{ sun, ...SYSTEM.generate({ seed, system }) }] : []
})
const protostars = young.filter(({ sun }) => sun.protostar)
const forming = protostars.filter(({ sun }) => YOUTH.isForming(sun))
const growing = protostars.filter(({ sun }) => !YOUTH.isForming(sun))
const primordial = young.filter(({ sun }) => sun.primordial)

function rows({ bodies }: (typeof young)[number]): number[] {
	return Array.from({ length: bodies.count }, (_, body) => body)
}

function planets(system: (typeof young)[number]): number[] {
	return rows(system).filter((body) => !ENTITIES.isAsteroid({ system, entity: system.stars.count + body }))
}

test("each kind of young system turns up", () => {
	for (const group of [forming, growing, primordial]) expect(group.length).toBeGreaterThan(2)
})

test("every planet around a protostar shares its orbit with a belt", () => {
	let bare = 0
	for (const system of protostars) {
		const { bodies } = system
		const belts = new Set(rows(system).flatMap((body) => (bodies.kind[body] === PLANET.BELT ? [bodies.axis[body]!] : [])))
		for (const body of rows(system)) if (bodies.sharedWith[body] === ALONE && !belts.has(bodies.axis[body]!)) bare++
	}
	expect(bare).toBe(0)
})

test("under two million years only gas giants have formed, with no medium ones and no moons", () => {
	const sizes = new Set(forming.flatMap((system) => planets(system).map((body) => system.bodies.size[body]!)))
	expect([...sizes].every((size) => [PLANET.NO_SIZE, PLANET.SMALL_JOVIAN, PLANET.LARGE_JOVIAN].includes(size))).toBe(true)
	expect(forming.every(({ moons }) => moons.count === 0)).toBe(true)
})

test("no rocky planet or moon outgrows its system's age", () => {
	let oversized = 0
	let unsized = 0
	for (const system of young) {
		const { sun, bodies, moons } = system
		for (const body of rows(system)) if (bodies.kind[body] !== PLANET.BELT && bodies.size[body]! < 0) unsized++
		for (const body of rows(system)) if (bodies.kind[body] !== PLANET.JOVIAN && bodies.size[body]! > YOUTH.largest(sun)) oversized++
		for (const size of moons.size.subarray(0, moons.count)) if (size > YOUTH.largest(sun)) oversized++
	}
	expect(oversized).toBe(0)
	expect(unsized).toBe(0)
	expect(growing.some(({ moons }) => moons.count > 0)).toBe(true)
})

test("growth past the cap becomes chunks below it", () => {
	const sun = { age: 0.0045, protostar: true, primordial: false }
	expect(YOUTH.grow({ sun, kind: PLANET.HELIAN, size: 12 })).toEqual({ kind: PLANET.DWARF, size: 4, chunks: 8 })
	expect([1, 2, 5, 6].map((die) => YOUTH.chunkSize({ sun, die }))).toEqual([4, 3, 0, -1])
	const older = { age: 0.0125, protostar: false, primordial: true }
	expect(YOUTH.grow({ sun: older, kind: PLANET.HELIAN, size: 15 })).toEqual({ kind: PLANET.HELIAN, size: 12, chunks: 3 })
	expect([1, 6].map((die) => YOUTH.chunkSize({ sun: older, die }))).toEqual([11, 6])
	expect(growing.some(({ bodies }) => bodies.sharedWith.subarray(0, bodies.count).some((host) => host !== ALONE))).toBe(true)
})

test("about one in six primordial planets shares its orbit with another", () => {
	let hosts = 0
	let shared = 0
	for (const system of primordial) {
		if (YOUTH.largest(system.sun) < 15) continue
		const { bodies } = system
		for (const body of planets(system)) {
			if (bodies.kind[body] === PLANET.BELT || bodies.trojanAngle[body] !== 0) continue
			if (bodies.sharedWith[body] === ALONE) hosts++
			else shared++
		}
	}
	expect(shared / hosts).toBeGreaterThan(0.11)
	expect(shared / hosts).toBeLessThan(0.23)
})

test("young rocky worlds have only early air and no native life", () => {
	let broken = 0
	const early = [ATMOSPHERE.VACUUM, ATMOSPHERE.TRACE, ATMOSPHERE.EXOTIC, ATMOSPHERE.INSIDIOUS, ATMOSPHERE.GAS]
	for (const { bodies, moons } of young) {
		for (const worlds of [bodies, moons]) {
			for (let row = 0; row < worlds.count; row++) {
				if (worlds.life[row] !== BIOSPHERE.STERILE && worlds.ecology[row] !== BIOSPHERE.ENGINEERED) broken++
				if (worlds.kind[row] === PLANET.JOVIAN || worlds.kind[row] === PLANET.BELT || worlds.thickness[row] === ATMOSPHERE.UNUSUAL) continue
				if (!early.includes(worlds.air[row]!)) broken++
			}
		}
	}
	expect(broken).toBe(0)
})
