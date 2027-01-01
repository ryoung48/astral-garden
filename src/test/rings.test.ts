import { expect, test } from "vitest"
import { PLANET } from "@/model/planet"
import { RINGS } from "@/model/rings"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"

const SAMPLES = 20000

function share({ kind, protostar, tier }: { kind: number; protostar: boolean; tier?: number }): number {
	let found = 0
	for (let i = 0; i < SAMPLES; i++) {
		const rings = RINGS.roll({ kind, protostar, mass: 50 + i * 0.01, diameter: 90000 + i * 3 })
		if (rings && (tier === undefined || rings.tier === tier)) found++
	}
	return found / SAMPLES
}

test("rings follow the odds for each kind of planet", () => {
	expect(share({ kind: PLANET.JOVIAN, protostar: false, tier: RINGS.MINOR })).toBeCloseTo(2 / 9, 1)
	expect(share({ kind: PLANET.JOVIAN, protostar: false, tier: RINGS.COMPLEX })).toBeCloseTo(1 / 9, 1)
	expect(share({ kind: PLANET.JOVIAN, protostar: true, tier: RINGS.DISK })).toBe(1)
	expect(share({ kind: PLANET.TERRESTRIAL, protostar: false })).toBeCloseTo(0.01, 2)
	expect(share({ kind: PLANET.TERRESTRIAL, protostar: false, tier: RINGS.COMPLEX })).toBe(0)
	expect(share({ kind: PLANET.DWARF, protostar: false })).toBe(0)
})

test("only ringed planets list rings under their orbit, and rings never change", () => {
	let ringed = 0
	for (let index = 0; index < 60; index++) {
		const system = SYSTEM.generate({ seed: "rings", system: index })
		for (let entity = 0; entity < ENTITIES.count(system); entity++) {
			const ref = { system, entity }
			const rings = ENTITIES.ringsOf(ref)
			expect(ENTITIES.ringsOf(ref)).toEqual(rings)
			expect(SYSTEM_STATS.entity({ ...ref, within: "Test" }).some(({ inputs }) => inputs.some(({ label }) => label === "Rings"))).toBe(rings !== null)
			if (!rings) continue
			ringed++
			expect(ENTITIES.isStar(ref) || ENTITIES.isMoon(ref) || ENTITIES.isBelt(ref)).toBe(false)
			expect(rings.inner).toBeGreaterThan(1)
			expect(rings.outer).toBeGreaterThan(rings.inner)
		}
	}
	expect(ringed).toBeGreaterThan(0)
})
