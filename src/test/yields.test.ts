import { expect, test } from "vitest"
import { SYSTEM } from "@/model/system"
import { DEPOSITS } from "@/model/system/deposits"
import { DEPOSIT_TOTALS } from "@/model/system/deposits/totals"
import { ENTITIES } from "@/model/system/entities"
import { SURVEY } from "@/model/system/survey"
import { BOX } from "@/shared/box"
import { SYSTEMS } from "@/test/systems"
import { RESOURCE_ART } from "@/ui/art/resources"
import { STAT_COLOR } from "@/ui/components/stat-color"
import { LAYOUT } from "@/ui/system/layout"
import { TAGS } from "@/ui/system/tags"

const seed = "deposits"

test("a system's total adds up its station deposits and counts its worlds by habitability, capitals included", () => {
	const systems = Int32Array.of(0, 5, 9)
	const totals = DEPOSIT_TOTALS.of({ seed, systems, homes: Int32Array.of(5) })
	for (const [at, index] of systems.entries()) {
		const system = SYSTEM.generate({ seed, system: index, capital: index === 5 })
		const expected = new Uint16Array(DEPOSIT_TOTALS.STRIDE)
		for (let entity = 0; entity < ENTITIES.count(system); entity++) {
			const ref = { system, entity }
			const score = SURVEY.habitability(ref)
			if (score > 0) expected[DEPOSIT_TOTALS.KINDS + Math.min(score, 10) - 1]!++
			if (DEPOSITS.isHabitable(ref)) continue
			for (const [resource, amount] of DEPOSITS.of(ref).entries()) expected[resource]! += amount
		}
		expect(totals.subarray(at * DEPOSIT_TOTALS.STRIDE, (at + 1) * DEPOSIT_TOTALS.STRIDE)).toEqual(expected)
	}
	expect(totals.subarray(DEPOSIT_TOTALS.STRIDE + DEPOSIT_TOTALS.KINDS, 2 * DEPOSIT_TOTALS.STRIDE).some((count) => count > 0)).toBe(true)
})

test("a resource row lists only what is there, in order, and is empty when nothing is", () => {
	expect(RESOURCE_ART.row({ amounts: new Uint8Array(DEPOSIT_TOTALS.KINDS) })).toBeNull()
	const row = RESOURCE_ART.row({ amounts: Uint8Array.of(3, 0, 12, 0, 0, 0, 0, 0, 0, 0) })!
	expect(row.items.map(({ label, value }) => `${label} ${value}`)).toEqual(["Energy 3", "Food 12"])
	expect(row.items.at(-1)!.center).toBeLessThan(row.width)
})

test("worlds are listed most habitable first, each in the color of its score, and worlds at 0 are left out", () => {
	expect(RESOURCE_ART.worlds(new Uint8Array(10))).toBeNull()
	const { items } = RESOURCE_ART.worlds(Uint8Array.of(2, 0, 0, 0, 0, 0, 0, 1, 0, 0))!
	expect(items.map(({ label, value }) => `${label}: ${value}`)).toEqual(["Habitability 8: 1", "Habitability 1: 2"])
	expect(items.map(({ color }) => color)).toEqual([8, 1].map((at) => STAT_COLOR.css({ scale: "habitability", at })))
})

test("a world above 0 leads its row with an icon in the color of its score, even without resources", () => {
	const amounts = new Uint8Array(DEPOSIT_TOTALS.KINDS)
	const { items } = RESOURCE_ART.row({ amounts, score: 7 })!
	expect(items.map(({ label, value, color }) => [label, value, color])).toEqual([["Habitability 7", "", STAT_COLOR.css({ scale: "habitability", at: 7 })]])
	expect(RESOURCE_ART.row({ amounts, score: 0 })).toBeNull()
})

test("resource rows sit beside their own body, never over each other, and appear as the view zooms in", () => {
	let shown = 0
	let near = 0
	let held = 0
	for (const [index, system] of SYSTEMS.first({ seed, count: 200 }).entries()) {
		const layout = LAYOUT.build({ system, index })
		const rows = Array.from({ length: layout.count }, (_, entity) =>
			RESOURCE_ART.row({ amounts: DEPOSITS.of({ system, entity }), score: SURVEY.habitability({ system, entity }) }),
		)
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
