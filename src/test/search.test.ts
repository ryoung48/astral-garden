import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { PLANET } from "@/model/planet"
import { RINGS } from "@/model/rings"
import { SEARCH } from "@/model/search"
import { FACETS } from "@/model/search/facets"
import { SPECTRUM } from "@/model/star/spectrum"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import { SUBCLASS } from "@/model/system/subclass"
import { TIDES } from "@/model/tides"
import { SPAN } from "@/shared/span"
import { GPU_TEST } from "@/test/gpu"

const seed = "search"
const systemCount = 300
const homes = Int32Array.of(4, 210)
const spans = SPAN.split({ total: systemCount, size: 200 })
const batches = await Promise.all(spans.map((span) => GPU_TEST.batch({ seed, systems: SPAN.numbers(span), homes })))
const index = { systemCount, parts: spans.map((span, at) => SEARCH.part({ batch: batches[at]!, ...span })) }
const systems = await GPU_TEST.systems({ seed, systems: GPU_TEST.first(systemCount), homes })

const idOf = (label: string) => FACETS.find({ text: label }).find((option) => option.label === label)!.id
const picksOf = (...labels: string[]) => labels.reduce((picks, label) => FACETS.toggle({ picks, option: idOf(label) }), FACETS.none())
const search = (...labels: string[]) => SEARCH.run({ ...index, picks: picksOf(...labels) })
const matching = (passes: (ref: EntityRef) => boolean) =>
	systems.flatMap((system, at) =>
		Array.from({ length: ENTITIES.count(system) }, (_, entity) => entity).some((entity) => passes({ system, entity })) ? [at] : [],
	)
const sorted = (found: Int32Array) => Array.from(found).sort((a, b) => a - b)
const isMoon = (ref: EntityRef) => ENTITIES.isMoon(ref)
const isSolid = (ref: EntityRef) => !ENTITIES.isStar(ref) && !ENTITIES.isBelt(ref)
const airOf = (ref: EntityRef) => ENTITIES.worldOf(ref).air

test("without filters every system is found", () => {
	expect(search().systems).toHaveLength(systemCount)
})

test("filters from different groups must fit the same world", () => {
	const both = matching((ref) => isMoon(ref) && airOf(ref) === ATMOSPHERE.BREATHABLE)
	expect(both.length).toBeGreaterThan(0)
	expect(sorted(search("Moon", "Breathable").systems)).toEqual(both)
})

test("filters from one group widen the search", () => {
	const either = matching((ref) => isSolid(ref) && (airOf(ref) === ATMOSPHERE.BREATHABLE || airOf(ref) === ATMOSPHERE.CORROSIVE))
	expect(sorted(search("Breathable", "Corrosive").systems)).toEqual(either)
})

test("star and world filters combine within a system", () => {
	const withDwarf = new Set(matching((ref) => ENTITIES.isStar(ref) && ref.system.stars.spectral[ref.entity] === SPECTRUM.WHITE_DWARF))
	const withAir = matching((ref) => isSolid(ref) && airOf(ref) === ATMOSPHERE.BREATHABLE)
	expect(sorted(search("White dwarf", "Breathable").systems)).toEqual(withAir.filter((system) => withDwarf.has(system)))
})

test("features must all hold at once, and capitals are searched as capitals", () => {
	const { systems: found, entities } = search("Homeworld", "Liquid water")
	expect(sorted(found)).toEqual([...homes])
	for (let at = 0; at < found.length; at++) expect(ENTITIES.worldOf({ system: systems[found[at]!]!, entity: entities[at]! }).air).toBe(ATMOSPHERE.BREATHABLE)
})

test("a count tells how many systems a filter would leave", () => {
	const { counts } = search("Moon", "K orange")
	for (const label of ["Breathable", "Frozen", "Liquid water", "Tectonic", "Two"]) {
		expect([label, counts[idOf(label)]]).toEqual([label, search("Moon", "K orange", label).systems.length])
	}
	expect(counts[idOf("Black hole")]).toBe(search("Moon", "Black hole").systems.length)
})

test("ring filters find each kind of ring, or both", () => {
	const minor = matching((ref) => ENTITIES.ringsOf(ref)?.tier === RINGS.MINOR)
	const any = matching((ref) => ENTITIES.ringsOf(ref) !== null)
	expect(minor.length).toBeGreaterThan(0)
	expect(any.length).toBeGreaterThan(minor.length)
	expect(sorted(search("Minor rings").systems)).toEqual(minor)
	expect(sorted(search("Minor rings", "Complex rings").systems)).toEqual(any)
})

test("oversized moons are at least 40% as wide as their planet", () => {
	const wide = matching((ref) => {
		if (!isMoon(ref)) return false
		const { bodies, moons } = ref.system
		const moon = ENTITIES.moonOf(ref)
		return moons.diameter[moon]! >= 0.4 * bodies.diameter[moons.body[moon]!]!
	})
	expect(wide.length).toBeGreaterThan(0)
	expect(sorted(search("Oversized moon").systems)).toEqual(wide)
})

test("unusual air can be searched as a whole or by kind", () => {
	const oddityOf = (ref: EntityRef) => {
		const { worlds, row } = ENTITIES.rowOf(ref)
		return isSolid(ref) ? worlds.oddity[row]! : 0
	}
	const any = matching((ref) => oddityOf(ref) > 0)
	expect(any.length).toBeGreaterThan(0)
	expect(sorted(search("Any unusual air").systems)).toEqual(any)
	for (const oddity of ATMOSPHERE.ODDITIES.slice(1)) {
		const label = oddity.charAt(0).toUpperCase() + oddity.slice(1)
		expect([label, sorted(search(label).systems)]).toEqual([label, matching((ref) => ATMOSPHERE.ODDITIES[oddityOf(ref)] === oddity)])
	}
})

test("options are found by everyday words", () => {
	const labels = (text: string) => FACETS.find({ text }).map(({ label }) => label)
	expect(labels("earth-like")).toContain("Garden world")
	expect(labels("lava")).toEqual(["Molten", "Meltball"])
	expect(labels("zzz")).toEqual([])
})

test("world type filters line up with the planet types", () => {
	for (const label of ["Rockball", "Jovian", "Vesperian"]) {
		const expected = matching((ref) => isSolid(ref) && PLANET.TYPES[ENTITIES.worldOf(ref).type] === label.toLowerCase())
		expect([label, sorted(search(label).systems)]).toEqual([label, expected])
	}
})

test("subclass filters find each subclass, or the worlds with none", () => {
	const subclassOf = (ref: EntityRef) => (isSolid(ref) ? (SUBCLASS.of(ref)?.name ?? "No subclass") : null)
	const found = new Set(systems.flatMap((system) => Array.from({ length: ENTITIES.count(system) }, (_, entity) => subclassOf({ system, entity }))))
	found.delete(null)
	expect(found).toContain("No subclass")
	expect(found.size).toBeGreaterThan(30)
	const { counts } = search()
	for (const name of found) {
		const expected = matching((ref) => subclassOf(ref) === name)
		expect([name, sorted(search(name!).systems)]).toEqual([name, expected])
		expect([name, counts[idOf(name!)]]).toEqual([name, expected.length])
	}
	const either = matching((ref) => isMoon(ref) && ["Lithic", "No subclass"].includes(subclassOf(ref)!))
	expect(sorted(search("Moon", "Lithic", "No subclass").systems)).toEqual(either)
})

test("composition filters find each material, carbon among them", () => {
	for (const label of PLANET.MATERIALS.map((material) => material.charAt(0).toUpperCase() + material.slice(1))) {
		const expected = matching((ref) => isSolid(ref) && PLANET.MATERIALS[ENTITIES.worldOf(ref).material] === label.toLowerCase())
		expect([label, sorted(search(label).systems)]).toEqual([label, expected])
	}
})

test("rotation and eccentricity filters sort worlds into buckets", () => {
	const worldOf = (ref: EntityRef) => {
		const { worlds, row } = ENTITIES.rowOf(ref)
		return { lock: worlds.lock[row]!, day: worlds.day[row]!, eccentricity: worlds.eccentricity[row]! }
	}
	const locked = matching((ref) => isSolid(ref) && worldOf(ref).lock === TIDES.STAR)
	expect(locked.length).toBeGreaterThan(0)
	expect(sorted(search("Star-locked").systems)).toEqual(locked)
	const earthly = matching((ref) => isSolid(ref) && worldOf(ref).lock === TIDES.FREE && worldOf(ref).day >= 18 && worldOf(ref).day < 30)
	expect(sorted(search("Earth-like spin").systems)).toEqual(earthly)
	const stretched = matching((ref) => isSolid(ref) && !ENTITIES.isRogue(ref) && worldOf(ref).eccentricity >= 0.3 && worldOf(ref).eccentricity < 0.6)
	expect(stretched.length).toBeGreaterThan(0)
	expect(sorted(search("Highly eccentric").systems)).toEqual(stretched)
})
