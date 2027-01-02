import { expect, test } from "vitest"
import { SYSTEM } from "@/model/system"
import { DEPOSITS } from "@/model/system/deposits"
import { DEPOSIT_TOTALS } from "@/model/system/deposits/totals"
import { ENTITIES } from "@/model/system/entities"
import { BOX } from "@/shared/box"
import { SYSTEMS } from "@/test/systems"
import { RESOURCE_ART } from "@/ui/art/resources"
import { LAYOUT } from "@/ui/system/layout"
import { TAGS } from "@/ui/system/tags"

const seed = "deposits"

test("a system's total adds up its station deposits and counts its habitable worlds, capitals included", () => {
	const systems = Int32Array.of(0, 5, 9)
	const totals = DEPOSIT_TOTALS.of({ seed, systems, homes: Int32Array.of(5) })
	for (const [at, index] of systems.entries()) {
		const system = SYSTEM.generate({ seed, system: index, capital: index === 5 })
		const expected = new Uint16Array(DEPOSIT_TOTALS.STRIDE)
		for (let entity = 0; entity < ENTITIES.count(system); entity++) {
			if (DEPOSITS.isHabitable({ system, entity })) {
				expected[DEPOSIT_TOTALS.KINDS]!++
				continue
			}
			for (const [resource, amount] of DEPOSITS.of({ system, entity }).entries()) expected[resource]! += amount
		}
		expect(totals.subarray(at * DEPOSIT_TOTALS.STRIDE, (at + 1) * DEPOSIT_TOTALS.STRIDE)).toEqual(expected)
	}
	expect(totals[DEPOSIT_TOTALS.STRIDE + DEPOSIT_TOTALS.KINDS]).toBeGreaterThan(0)
})

test("a resource row lists only what is there, in order, and is empty when nothing is", () => {
	expect(RESOURCE_ART.row({ amounts: new Uint8Array(DEPOSIT_TOTALS.KINDS) })).toBeNull()
	const row = RESOURCE_ART.row({ amounts: Uint8Array.of(3, 0, 12, 0, 0, 0, 0, 0, 0, 0), habitable: 1 })!
	expect(row.items.map(({ label, value }) => `${label} ${value}`)).toEqual(["Energy 3", "Food 12", "Habitable worlds 1"])
	expect(row.items.at(-1)!.center).toBeLessThan(row.width)
})

test("resource rows sit beside their own body, never over each other, and appear as the view zooms in", () => {
	let shown = 0
	let near = 0
	let held = 0
	for (const [index, system] of SYSTEMS.first({ seed, count: 200 }).entries()) {
		const layout = LAYOUT.build({ system, index })
		const rows = Array.from({ length: layout.count }, (_, entity) => RESOURCE_ART.row({ amounts: DEPOSITS.of({ system, entity }) }))
		const names = rows.map((_, entity) => ENTITIES.name({ system, entity }))
		const place = (unit: number) => TAGS.place({ system, layout, names, rows, selected: 0, unit }).badges
		const { left, right, top, bottom } = layout.bounds
		const badges = place(Math.max(right - left, bottom - top) / 850)
		for (const [at, badge] of badges.entries()) {
			expect(badge.x).toBe(layout.x[badge.entity])
			expect(badges.slice(at + 1).some((other) => BOX.overlaps(badge, other))).toBe(false)
		}
		shown += badges.length
		near += place(0.05).length
		held += rows.filter((row) => row !== null).length
	}
	expect(shown / held).toBeGreaterThan(0.6)
	expect(near / held).toBeGreaterThan(0.95)
})
