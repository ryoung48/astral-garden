import { expect, test } from "vitest"
import { CALENDAR } from "@/model/calendar"
import { CLAIM } from "@/model/claim"
import { GALAXY } from "@/model/galaxy"
import { WORLD } from "@/model/world"
import type { World } from "@/model/world/types"

const galaxy = GALAXY.generate({ seed: "starreach", shape: "spiral_2", size: "medium" })
const create = () => WORLD.create({ galaxy, seed: "starreach" })

function touches({ owner }: World, system: number, nation: number): boolean {
	for (let i = galaxy.laneAdjOffset[system]!; i < galaxy.laneAdjOffset[system + 1]!; i++) if (owner[galaxy.laneAdjList[i]!] === nation) return true
	return false
}

test("the clock starts at the year 3000", () => {
	expect(CALENDAR.label(0)).toBe("3000.01.01")
	expect(CALENDAR.label(CALENDAR.DAYS_PER_YEAR)).toBe("3001.01.01")
})

test("each nation starts with its one capital", () => {
	const world = create()
	expect(world.owner.filter((nation) => nation !== CLAIM.NONE).length).toBe(galaxy.homes.length)
	for (const [nation, home] of galaxy.homes.entries()) expect(world.owner[home]).toBe(nation)
})

test("a claim takes its survey and outpost time", () => {
	const world = create()
	const target = world.target[0]!
	const days = CLAIM.totalDays(world.bodies[target]!)
	WORLD.advance({ world, days: days - 1 })
	expect(world.owner[target]).toBe(CLAIM.NONE)
	WORLD.advance({ world, days: 1 })
	expect(world.owner[target]).toBe(0)
})

test("claims only take unowned neighbors, one at a time", () => {
	const world = create()
	let broken = 0
	while (world.target.some((target) => target !== CLAIM.NONE)) {
		const before = world.owner.slice()
		const chosen = world.target.filter((target) => target !== CLAIM.NONE)
		if (new Set(chosen).size !== chosen.length) broken++
		for (const [nation, target] of world.target.entries()) {
			if (target !== CLAIM.NONE && (before[target] !== CLAIM.NONE || !touches(world, target, nation))) broken++
		}
		WORLD.advance({ world, days: 30 })
		if (before.some((nation, system) => nation !== CLAIM.NONE && world.owner[system] !== nation)) broken++
	}
	expect(broken).toBe(0)
	expect(world.owner.every((nation) => nation !== CLAIM.NONE)).toBe(true)
	expect(world.held.reduce((sum, count) => sum + count, 0)).toBe(galaxy.systemCount)
})

function nearestOpen(world: World, nation: number, open: (system: number) => boolean): number {
	const home = galaxy.homes[nation]!
	const distance = (system: number) =>
		(galaxy.positions[2 * system]! - galaxy.positions[2 * home]!) ** 2 + (galaxy.positions[2 * system + 1]! - galaxy.positions[2 * home + 1]!) ** 2
	let best: number = CLAIM.NONE
	for (let system = 0; system < galaxy.systemCount; system++) {
		if (open(system) && touches(world, system, nation) && (best === CLAIM.NONE || distance(system) < distance(best))) best = system
	}
	return best
}

test("each new claim is the open neighbor nearest the capital", () => {
	const world = create()
	let wrong = 0
	for (let day = 0; day < 6000; day++) {
		const logged = world.logged
		WORLD.advance({ world, days: 1 })
		const finished = Array.from(world.log.subarray(logged, world.logged), (system) => world.owner[system]!)
		const taken = new Set(world.target.filter((target, nation) => target !== CLAIM.NONE && !finished.includes(nation)))
		for (const nation of finished) {
			const expected = nearestOpen(world, nation, (system) => world.owner[system] === CLAIM.NONE && !taken.has(system))
			if (world.target[nation] !== expected) wrong++
			taken.add(expected)
		}
	}
	expect(wrong).toBe(0)
})

test("the log lists every owned system once", () => {
	const world = create()
	WORLD.advance({ world, days: 6000 })
	const listed = world.log.subarray(0, world.logged)
	expect(new Set(listed).size).toBe(world.logged)
	expect(world.owner.filter((nation) => nation !== CLAIM.NONE).length).toBe(world.logged)
})
