import { expect, test } from "vitest"
import { PLANET } from "@/model/planet"
import { SYSTEM } from "@/model/system"
import { DEPOSITS } from "@/model/system/deposits"
import type { Resource } from "@/model/system/deposits/catalog/types"
import type { Site } from "@/model/system/deposits/sites/types"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEMS } from "@/test/systems"

const found = SYSTEMS.first({ seed: "deposits", count: 3000 }).flatMap((system) =>
	Array.from({ length: ENTITIES.count(system) }, (_, entity) => {
		const ref = { system, entity }
		return { ref, site: DEPOSITS.site(ref), amounts: DEPOSITS.of(ref) }
	}),
)
const amountOf = ({ amounts }: { amounts: Uint8Array }, resource: Resource) => amounts[DEPOSITS.RESOURCES.indexOf(resource)]!
const at = (...sites: Site[]) => {
	const bodies = found.filter(({ site }) => sites.includes(site))
	expect(bodies.length).toBeGreaterThan(0)
	return bodies
}
const SETTLED: Site[] = ["dry world", "cold world", "wet world"]
const isStar = ({ ref }: (typeof found)[number]) => ENTITIES.isStar(ref)

test("the same body always offers the same", () => {
	const again = SYSTEM.generate({ seed: "deposits", system: 0 })
	for (let entity = 0; entity < ENTITIES.count(again); entity++) expect(DEPOSITS.of({ system: again, entity })).toEqual(found[entity]!.amounts)
})

test("every main star offers something", () => {
	for (const { amounts } of found.filter((body) => isStar(body) && body.ref.entity === 0)) expect(Math.max(...amounts)).toBeGreaterThan(0)
})

test("bodies other than habitable worlds offer one thing at most", () => {
	for (const { amounts } of found.filter(({ site }) => !SETTLED.includes(site))) {
		expect(amounts.filter((amount) => amount > 0).length).toBeLessThanOrEqual(1)
	}
})

test("about 8% of barren worlds have minerals, and nothing else", () => {
	const barren = at("barren")
	const rich = barren.filter((body) => amountOf(body, "minerals") > 0)
	expect(rich.length / barren.length).toBeGreaterThan(0.065)
	expect(rich.length / barren.length).toBeLessThan(0.095)
	for (const { amounts } of barren) expect(amounts.reduce((sum, amount) => sum + amount, 0)).toBeLessThanOrEqual(5)
})

test("rare resources stay where Stellaris puts them", () => {
	const places: [Resource, Site[]][] = [
		["zro", ["toxic"]],
		["exotic gas", ["toxic", "gas giant", "icy asteroids", ...SETTLED]],
		["rare crystals", ["frozen", "icy asteroids", ...SETTLED]],
		["volatile motes", ["molten", "rocky asteroids", ...SETTLED]],
		["food", SETTLED],
	]
	for (const [resource, sites] of places) {
		const holders = found.filter((body) => amountOf(body, resource) > 0)
		expect(holders.length).toBeGreaterThan(0)
		for (const { site } of holders) expect(sites).toContain(site)
	}
})

test("habitable worlds show what a full planet makes: 8 per slot of common resources, 3 of rare ones", () => {
	for (const { amounts } of at(...SETTLED)) {
		for (const [resource, amount] of amounts.entries()) expect(amount % (resource <= DEPOSITS.RESOURCES.indexOf("food") ? 8 : 3)).toBe(0)
	}
})

test("habitable worlds always have energy, minerals and food", () => {
	for (const body of at(...SETTLED)) {
		expect(amountOf(body, "energy")).toBeGreaterThanOrEqual(24)
		expect(amountOf(body, "minerals")).toBeGreaterThanOrEqual(8)
		expect(amountOf(body, "food")).toBeGreaterThanOrEqual(24)
	}
})

test("gas giants and helians count as gas giants", () => {
	for (const { ref } of at("gas giant")) expect(["jovian", "helian", "proto-helian"]).toContain(PLANET.TYPES[ENTITIES.worldOf(ref).type])
})

test("a capital's homeworld can feed a colony but has nothing rare", () => {
	const system = SYSTEM.generate({ seed: "deposits", system: 1, capital: true })
	const homes = Array.from({ length: ENTITIES.count(system) }, (_, entity) => ({ system, entity })).filter((ref) => SETTLED.includes(DEPOSITS.site(ref)))
	expect(homes.length).toBeGreaterThan(0)
	const amounts = homes.map((ref) => DEPOSITS.of(ref))
	expect(amounts.some((held) => amountOf({ amounts: held }, "food") > 0 && amountOf({ amounts: held }, "exotic gas") === 0)).toBe(true)
})
