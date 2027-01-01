import { expect, test } from "vitest"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { SPECTRUM } from "@/model/star/spectrum"
import { SYSTEM } from "@/model/system"
import { HIERARCHY } from "@/model/system/hierarchy"
import { REGIONS } from "@/model/system/regions"
import { SYSTEM_STARS } from "@/model/system/stars"

const seed = "starreach"
const systems = Array.from({ length: 2000 }, (_, system) => SYSTEM.generate({ seed, system }))

test("a system is the same every time and uses the map's stars", () => {
	for (const system of [0, 7, 1999]) {
		expect(SYSTEM.generate({ seed, system })).toEqual(systems[system])
		expect(SYSTEM_STARS.roll({ seed, system })).toEqual(systems[system]!.stars)
	}
	expect(SYSTEM.generate({ seed: "other", system: 0 })).not.toEqual(systems[0])
})

test("every body orbits inside the space its stars leave stable", () => {
	let broken = 0
	for (const { stars, bodies } of systems) {
		const regions = REGIONS.of(stars)
		for (let body = 0; body < bodies.count; body++) {
			const region = regions.center.indexOf(bodies.center[body]!)
			const axis = bodies.axis[body]!
			if (region < 0 || !(axis >= regions.innermost[region]! && axis <= regions.outermost[region]!)) broken++
			if (!(bodies.years[body]! > 0 && bodies.eccentricity[body]! >= 0 && bodies.eccentricity[body]! < 1)) broken++
			if (bodies.kind[body] !== PLANET.BELT && !(bodies.mass[body]! > 0 && bodies.diameter[body]! > 0)) broken++
		}
	}
	expect(broken).toBe(0)
})

test("neighboring planets keep a stable distance", () => {
	let crowded = 0
	for (const { stars, bodies } of systems) {
		const last = new Map<number, number>()
		for (let body = 0; body < bodies.count; body++) {
			if (bodies.trojanOf[body] !== -1 || bodies.kind[body] === PLANET.BELT) continue
			const center = bodies.center[body]!
			const inner = last.get(center)
			last.set(center, body)
			if (inner === undefined) continue
			const hostMass = center === REGIONS.BARYCENTER ? HIERARCHY.pairMass({ stars, star: 0 }) : stars.mass[center]!
			const clear = ORBIT.nextClearAxis({ axis: bodies.axis[inner]!, innerMass: bodies.mass[inner]!, outerMass: bodies.mass[body]!, hostMass })
			if (bodies.axis[body]! < clear * (1 - 1e-9)) crowded++
		}
	}
	expect(crowded).toBe(0)
})

test("each belt is a band around its own orbit with a full composition", () => {
	let broken = 0
	for (const { bodies, belts } of systems) {
		for (let belt = 0; belt < belts.count; belt++) {
			const axis = bodies.axis[belts.body[belt]!]!
			if (bodies.kind[belts.body[belt]!] !== PLANET.BELT) broken++
			if (!(belts.inner[belt]! <= axis && axis <= belts.outer[belt]! && belts.inner[belt]! < belts.outer[belt]!)) broken++
			if (belts.metal[belt]! + belts.stone[belt]! + belts.carbon[belt]! > 100) broken++
		}
	}
	expect(broken).toBe(0)
})

test("a companion is never heavier than the living star it orbits", () => {
	let heavier = 0
	for (const { stars } of systems) {
		for (let star = 1; star < stars.count; star++) {
			const parent = stars.parent[star]!
			if (SPECTRUM.isRemnant(stars.spectral[parent]!) || !SPECTRUM.isMainSequence(stars.spectral[star]!)) continue
			if (stars.mass[star]! > stars.mass[parent]!) heavier++
		}
	}
	expect(heavier).toBe(0)
})
