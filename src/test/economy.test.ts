import { expect, test } from "vitest"
import { ECONOMY } from "@/model/economy"
import { PROSPECTS } from "@/model/economy/prospects"
import { RULES } from "@/model/economy/rules"
import type { Economy } from "@/model/economy/types"
import { WARES } from "@/model/economy/wares"
import { GALAXY } from "@/model/galaxy"
import { WORLD } from "@/model/world"

const seed = "starreach"
const galaxy = GALAXY.generate({ seed, shape: "spiral_2", size: "tiny" })
const prospects = PROSPECTS.of({ galaxy, seed })
const create = (rules = RULES.DEFAULT) => ECONOMY.create({ world: WORLD.create({ galaxy, seed }), prospects, rules })
const after = (years: number, economy = create()) => {
	ECONOMY.advance({ economy, years })
	return economy
}
const empire = (table: Float64Array, nation: number) => table.slice(nation * WARES.COUNT, (nation + 1) * WARES.COUNT)
const total = (values: Float64Array) => values.reduce((sum, value) => sum + value, 0)
const goodsOf = (table: Float64Array) => table.filter((_, at) => at % WARES.COUNT === WARES.GOODS)

function coloniesOf({ home, next }: Economy, nation: number): number[] {
	const found: number[] = []
	for (let colony = home[nation]!; colony !== ECONOMY.NONE; colony = next[colony]!) found.push(colony)
	return found
}

test("every empire starts with the same people and stockpile", () => {
	const economy = create()
	for (let nation = 1; nation < galaxy.homes.length; nation++) {
		expect(economy.people[nation]).toBe(economy.people[0])
		expect(empire(economy.stock, nation)).toEqual(empire(economy.stock, 0))
	}
})

test("the same seed gives the same history", () => {
	const [one, two] = [after(120), after(120)]
	expect(one.people).toEqual(two.people)
	expect(one.stock).toEqual(two.stock)
})

test("settlers come from the homeworld", () => {
	const still = { ...RULES.DEFAULT, growth: 0 }
	const economy = create(still)
	const before = total(economy.people)
	after(60, economy)
	expect(economy.colonies).toBeGreaterThan(galaxy.homes.length)
	expect(total(economy.people)).toBeCloseTo(before, 6)
})

test("colonies run outward from the capital", () => {
	const economy = after(150)
	for (let nation = 0; nation < galaxy.homes.length; nation++) {
		const distances = coloniesOf(economy, nation).map((colony) => economy.distance[colony]!)
		expect(distances).toEqual(distances.toSorted((a, b) => a - b))
	}
})

test("primitive worlds are left alone", () => {
	const economy = after(400)
	const settled = economy.colonies - galaxy.homes.length
	const unowned = prospects.system.filter((system, prospect) => prospects.primitive[prospect] === 0 && economy.world.owner[system] === ECONOMY.NONE).length
	expect(settled + unowned).toBe(prospects.primitive.filter((primitive) => primitive === 0).length)
})

test("stockpiles never run below nothing", () => {
	const economy = create({ ...RULES.DEFAULT, foodPerBillion: 12, goodsPerBillion: 12, energyPerOutput: 1 })
	for (let year = 0; year < 200; year++) {
		after(1, economy)
		expect(Math.min(...economy.stock)).toBeGreaterThanOrEqual(0)
	}
})

test("hunger shrinks an empire until its food is enough", () => {
	const economy = create({ ...RULES.DEFAULT, foodPerBillion: 20 })
	const start = total(economy.people)
	after(20, economy)
	expect(total(economy.people)).toBeLessThan(start)
	expect(Math.min(...economy.people.subarray(0, galaxy.homes.length))).toBeGreaterThan(1)
})

test("shortages reach the edge before the capital", () => {
	const economy = after(200, create({ ...RULES.DEFAULT, goodsPerBillion: 5, distanceCalm: 0 }))
	let uneven = 0
	for (let nation = 0; nation < galaxy.homes.length; nation++) {
		const colonies = coloniesOf(economy, nation)
		const edge = economy.stability[colonies.at(-1)!]!
		const capital = economy.stability[colonies[0]!]!
		expect(edge).toBeLessThanOrEqual(capital)
		uneven += Number(edge < capital)
	}
	expect(uneven).toBeGreaterThan(0)
})

test("factories start again after a stockpile is emptied", () => {
	const economy = after(100)
	economy.stock.fill(0)
	after(1, economy)
	expect(total(goodsOf(economy.made))).toBe(0)
	after(10, economy)
	expect(Math.min(...goodsOf(economy.made))).toBeGreaterThan(10)
})

test("marginal worlds add colonies only when they are opened", () => {
	const rules = { ...RULES.DEFAULT, marginalRoom: 0.25 }
	const opened = PROSPECTS.of({ galaxy, seed, marginal: true })
	expect(opened.size.length).toBeGreaterThan(prospects.size.length)
	const economy = after(300, ECONOMY.create({ world: WORLD.create({ galaxy, seed }), prospects: opened, rules }))
	expect(economy.colonies).toBeGreaterThan(after(300).colonies)
	expect(Math.max(...prospects.score)).toBe(Math.max(...opened.score))
})

test("an unknown rule is refused", () => {
	expect(RULES.from({ growth: "0.05" }).growth).toBe(0.05)
	expect(() => RULES.from({ grwth: "0.05" })).toThrow()
})
