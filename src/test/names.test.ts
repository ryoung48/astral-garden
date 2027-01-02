import { expect, test } from "vitest"
import { GALAXY } from "@/model/galaxy"
import type { Galaxy } from "@/model/galaxy/types"
import { WORLD } from "@/model/world"
import { SPOT } from "@/ui/map/names/spot"

function row(points: [number, number][]): Galaxy {
	const galaxy = GALAXY.generate({ seed: "names", shape: "spiral_2", size: "tiny" })
	const offsets = Int32Array.from({ length: points.length + 1 }, (_, system) => Math.max(0, Math.min(2 * system - 1, 2 * points.length - 2)))
	const neighbors = points.flatMap((_, system) => [system - 1, system + 1].filter((other) => other >= 0 && other < points.length))
	return { ...galaxy, systemCount: points.length, positions: Float32Array.from(points.flat()), laneAdjOffset: offsets, laneAdjList: Int32Array.from(neighbors) }
}

const line = (count: number, tilt = 0): [number, number][] => Array.from({ length: count }, (_, at) => [at * 10 * Math.cos(tilt), at * 10 * Math.sin(tilt)])

test("a name lies along the middle of its nation's systems", () => {
	const systems = Int32Array.from({ length: 15 }, (_, system) => system)
	const flat = SPOT.find({ galaxy: row(line(15)), systems, spacing: 10 })
	expect(flat).toMatchObject({ angle: 0, x: 70, y: 0 })
	const tilted = SPOT.find({ galaxy: row(line(15, Math.PI / 4)), systems, spacing: 10 })
	expect(tilted.angle).toBeCloseTo(Math.PI / 4)
	expect(tilted.width).toBeCloseTo(flat.width)
})

test("a name never runs across another nation's system", () => {
	const { x, width } = SPOT.find({ galaxy: row(line(7)), systems: Int32Array.of(0, 1, 3, 4, 5, 6), spacing: 10 })
	expect(x - width / 2).toBeGreaterThan(20)
})

test("every nation has a spot within its own territory", () => {
	const galaxy = GALAXY.generate({ seed: "starreach", shape: "spiral_2", size: "medium" })
	const world = WORLD.create({ galaxy, seed: "starreach" })
	WORLD.advance({ world, days: 50_000 })
	for (const nation of galaxy.homes.keys()) {
		const systems = Int32Array.from(world.owner.keys()).filter((system) => world.owner[system] === nation)
		const spot = SPOT.find({ galaxy, systems, spacing: 15 })
		expect(spot.width).toBeGreaterThan(0)
		const nearest = Math.min(...Array.from(systems, (system) => Math.hypot(galaxy.positions[2 * system]! - spot.x, galaxy.positions[2 * system + 1]! - spot.y)))
		expect(nearest).toBeLessThan(30)
	}
})
