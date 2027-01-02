import { expect, test } from "vitest"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { SPECTRUM } from "@/model/star/spectrum"
import type { Regions } from "@/model/system/regions/types"
import { GPU_TEST } from "@/test/gpu"

const seed = "starreach"
const ROUNDING = 2e-5
const MIN_HILL_SPACING = 7.5
const hostMassOf = ({ regions, center }: { regions: Regions; center: number }) => regions.mass[regions.center.indexOf(center)] ?? 0
const hillShare = (mass: number, hostMass: number) => Math.cbrt(mass / (3 * hostMass * ORBIT.EARTHS_PER_SUN))
const hillRadius = ({ axis, mass, hostMass }: { axis: number; mass: number; hostMass: number }) => axis * ORBIT.AU_KM * hillShare(mass, hostMass)
const nextClearAxis = ({ axis, innerMass, outerMass, hostMass }: { axis: number; innerMass: number; outerMass: number; hostMass: number }) => {
	const half = (MIN_HILL_SPACING / 2) * hillShare(innerMass + outerMass, hostMass)
	return half >= 1 ? Number.POSITIVE_INFINITY : (axis * (1 + half)) / (1 - half)
}
const systems = await GPU_TEST.systems({ seed, systems: GPU_TEST.first(2000) })

test("a system is the same every time and uses the map's stars", async () => {
	const some = [0, 7, 1999]
	const again = some.map((system) => systems[system])
	expect(await GPU_TEST.systems({ seed, systems: some })).toEqual(again)
	expect(await GPU_TEST.stars({ seed, systems: some })).toEqual(again.map((system) => system!.stars))
	expect(await GPU_TEST.systems({ seed: "other", systems: [0] })).not.toEqual(systems.slice(0, 1))
})

test("every body orbits inside the space its stars leave stable", () => {
	let broken = 0
	for (const { regions, bodies } of systems.filter(({ stars }) => stars.count > 0)) {
		for (let body = 0; body < bodies.count; body++) {
			const region = regions.center.indexOf(bodies.center[body]!)
			const axis = bodies.axis[body]!
			if (region < 0 || !(axis >= regions.innermost[region]! * (1 - ROUNDING) && axis <= regions.outermost[region]! * (1 + ROUNDING))) broken++
			if (!(bodies.years[body]! > 0 && bodies.eccentricity[body]! >= 0 && bodies.eccentricity[body]! < 1)) broken++
			if (bodies.kind[body] !== PLANET.BELT && !(bodies.mass[body]! > 0 && bodies.diameter[body]! > 0)) broken++
		}
	}
	expect(broken).toBe(0)
})

test("neighboring planets keep a stable distance", () => {
	let crowded = 0
	for (const { regions, bodies } of systems) {
		const last = new Map<number, number>()
		for (let body = 0; body < bodies.count; body++) {
			if (bodies.sharedWith[body] !== -1 || bodies.kind[body] === PLANET.BELT) continue
			const center = bodies.center[body]!
			const inner = last.get(center)
			last.set(center, body)
			if (inner === undefined) continue
			const hostMass = hostMassOf({ regions, center })
			const clear = nextClearAxis({ axis: bodies.axis[inner]!, innerMass: bodies.mass[inner]!, outerMass: bodies.mass[body]!, hostMass })
			if (bodies.axis[body]! < clear * (1 - ROUNDING)) crowded++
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
			if (!(belts.inner[belt]! <= axis * (1 + ROUNDING) && axis <= belts.outer[belt]! * (1 + ROUNDING) && belts.inner[belt]! < belts.outer[belt]!)) broken++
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
			if (SPECTRUM.isRemnant(stars.spectral[parent]!) || stars.spectral[star]! > SPECTRUM.IDS.indexOf("M")) continue
			if (stars.mass[star]! > stars.mass[parent]!) heavier++
		}
	}
	expect(heavier).toBe(0)
})

test("moons sit in order between their planet's surface and the edge of its pull", () => {
	let broken = 0
	let total = 0
	for (const { regions, bodies, moons } of systems) {
		total += moons.count
		for (let moon = 0; moon < moons.count; moon++) {
			const body = moons.body[moon]!
			const hostMass = hostMassOf({ regions, center: bodies.center[body]! })
			const distance = moons.distance[moon]!
			const eccentricity = moons.eccentricity[moon]!
			const edge = hillRadius({ axis: bodies.axis[body]!, mass: bodies.mass[body]!, hostMass })
			if (body >= bodies.count || bodies.kind[body] === PLANET.BELT || bodies.sharedWith[body] !== -1) broken++
			if (
				!(
					eccentricity >= 0 &&
					distance * (1 - eccentricity) > (bodies.diameter[body]! + moons.diameter[moon]!) / 2 &&
					distance * (1 + eccentricity) < edge * (1 + ROUNDING)
				)
			)
				broken++
			if (!(moons.days[moon]! > 0 && moons.mass[moon]! > 0 && moons.diameter[moon]! <= bodies.diameter[body]!)) broken++
			if (moon > 0 && moons.body[moon - 1] === body && moons.distance[moon - 1]! >= distance) broken++
		}
	}
	expect(broken).toBe(0)
	expect(total).toBeGreaterThan(systems.length)
})

test("every planet type turns up", async () => {
	const seen = new Set<number>()
	const note = ({ type, count }: { type: Uint8Array; count: number }) => {
		for (const id of type.subarray(0, count)) seen.add(id)
	}
	for (const { bodies, moons } of await GPU_TEST.systems({ seed, systems: GPU_TEST.first(8000) })) {
		note(bodies)
		note(moons)
	}
	expect(PLANET.TYPES.filter((_, type) => !seen.has(type))).toEqual([])
})
