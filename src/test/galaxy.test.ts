import { expect, test } from "vitest"
import { GALAXY } from "@/model/galaxy"
import { SHAPES } from "@/model/galaxy/shapes"
import { SIZES } from "@/model/galaxy/sizes"
import type { Galaxy } from "@/model/galaxy/types"

function reached({ laneAdjOffset, laneAdjList }: Galaxy): number {
	const seen = new Set([0])
	for (const system of seen) {
		for (let i = laneAdjOffset[system]!; i < laneAdjOffset[system + 1]!; i++) seen.add(laneAdjList[i]!)
	}
	return seen.size
}

test.each(SHAPES.IDS)("%s galaxy is complete and connected", (shape) => {
	const galaxy = GALAXY.generate({ seed: "starreach", shape, size: "medium" })
	expect(galaxy.systemCount).toBe(SIZES.SYSTEMS[SIZES.indexOf("medium")])
	expect(galaxy.lanes.length).toBe(galaxy.laneCount * 2)
	expect(reached(galaxy)).toBe(galaxy.systemCount)
	const tally = galaxy.laneTally
	expect(tally[0] - tally[1] - tally[2] - tally[3] - tally[4] + tally[5] + tally[6]).toBe(galaxy.laneCount)
})

test("a seed gives the same galaxy every time", () => {
	const params = { seed: "repeat", shape: "bar", size: "small" } as const
	expect(GALAXY.generate(params)).toEqual(GALAXY.generate(params))
})

test("hyperlane neighbors have nearby system numbers", () => {
	const { lanes, laneCount, systemCount } = GALAXY.generate({ seed: "starreach", shape: "spiral_2", size: "colossal" })
	const gaps = Array.from({ length: laneCount }, (_, lane) => Math.abs(lanes[2 * lane]! - lanes[2 * lane + 1]!)).sort((a, b) => a - b)
	expect(gaps[laneCount >> 1]!).toBeLessThan(systemCount / 100)
})
