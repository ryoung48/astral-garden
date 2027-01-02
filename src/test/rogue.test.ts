import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import { GALAXY } from "@/model/galaxy"
import { NAMING } from "@/model/naming"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { SEARCH } from "@/model/search"
import { FACETS } from "@/model/search/facets"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import { STAT_COLOR } from "@/ui/components/stat-color"
import { LAYOUT } from "@/ui/system/layout"
import { GPU_TEST } from "@/test/gpu"

const seed = "rogues"
const SYSTEMS = 40_000
const skies = await GPU_TEST.stars({ seed, systems: GPU_TEST.first(SYSTEMS) })
const indexes = GPU_TEST.first(SYSTEMS).filter((system) => skies[system]!.count === 0)
const rogues = await GPU_TEST.systems({ seed, systems: indexes })
const entitiesOf = (system: (typeof rogues)[number]) => Array.from({ length: ENTITIES.count(system) }, (_, entity) => ({ system, entity }))
const inRange = ({ value, from, to }: { value: number; from: number; to: number }) => {
	expect(value).toBeGreaterThan(from)
	expect(value).toBeLessThan(to)
}

test("about 1 in 100 systems is a rogue planet, and no capital is", async () => {
	inRange({ value: rogues.length / SYSTEMS, from: 0.008, to: 0.012 })
	for (const { count } of await GPU_TEST.stars({ seed, systems: indexes, homes: indexes })) expect(count).toBe(1)
})

test("about 6 in 10 rogues are gas giants, mostly small ones, and the rest are large rocky planets", () => {
	const share = (size: number) => rogues.filter(({ bodies }) => bodies.size[0] === size).length / rogues.length
	inRange({ value: share(PLANET.SMALL_JOVIAN), from: 0.24, to: 0.36 })
	inRange({ value: share(PLANET.LARGE_JOVIAN), from: 0.06, to: 0.14 })
	const rocky = rogues.filter(({ bodies }) => bodies.kind[0] !== PLANET.JOVIAN)
	inRange({ value: rocky.length / rogues.length, from: 0.34, to: 0.46 })
	expect(rocky.every(({ bodies }) => bodies.kind[0] === PLANET.TERRESTRIAL && bodies.size[0]! >= 10 && bodies.size[0]! <= 15)).toBe(true)
})

test("a rogue is one planet with its moons, warmed only from inside", () => {
	let broken = 0
	for (const system of rogues) {
		const { bodies, belts, moons } = system
		if (bodies.count !== 1 || belts.count !== 0) broken++
		for (const { system: of, entity } of entitiesOf(system)) {
			const { worlds, row } = ENTITIES.rowOf({ system: of, entity })
			if (worlds.kelvin[row] !== worlds.hottest[row] || worlds.kelvin[row] !== worlds.coldest[row]) broken++
			if (worlds.kelvin[row]! < ORBIT.kelvin(ENTITIES.sunOf({ system: of, entity })) - 1e-3) broken++
		}
		for (let moon = 0; moon < moons.count; moon++) {
			if (!Number.isFinite(moons.distance[moon]! + moons.days[moon]! + moons.eccentricity[moon]! + moons.day[moon]!)) broken++
		}
	}
	expect(broken).toBe(0)
	const moons = rogues.flatMap(({ moons: { kelvin, count } }) => [...kelvin.subarray(0, count)])
	expect(moons.filter((kelvin) => kelvin < 150).length / moons.length).toBeGreaterThan(0.8)
	expect(moons.some((kelvin) => kelvin > 273)).toBe(true)
})

test("every rogue body has its own name, readable stats with colors, and a place in the list", () => {
	const bad: string[] = []
	for (const system of rogues) {
		const entities = entitiesOf(system)
		if (new Set(entities.map(ENTITIES.name)).size !== entities.length) bad.push("name")
		if (ENTITIES.listed({ system, entity: 0 }).length !== entities.length) bad.push("list")
		const stats = entities.flatMap((ref) => SYSTEM_STATS.entity({ ...ref, within: "AG 000-00" }))
		for (const stat of [...SYSTEM_STATS.overview(system), ...stats]) {
			if (stat.inputs.length === 0 || /NaN|undefined|Infinity|null|\bStar\b/.test(JSON.stringify(stat).replace('"label":"Stars"', "")))
				bad.push(JSON.stringify(stat))
			if (new Set(stat.inputs.map(({ label }) => label)).size !== stat.inputs.length) bad.push(`twice: ${stat.label}`)
		}
		for (const { label, tint } of stats) if (!tint || !STAT_COLOR.css(tint)) bad.push(`swatch: ${label}`)
	}
	expect(bad).toEqual([])
})

test("the diagram centers on the planet with its moons around it", () => {
	for (const [at, system] of rogues.entries()) {
		const layout = LAYOUT.build({ system, index: indexes[at]! })
		expect([layout.x[0], layout.y[0]]).toEqual([0, 0])
		expect([...layout.x, ...layout.y, ...Object.values(layout.bounds)].every(Number.isFinite)).toBe(true)
		for (let entity = 1; entity < layout.count; entity++) expect(layout.orbit[entity]).toBeGreaterThan(layout.radius[0]!)
	}
})

test("the search finds exactly the rogue planets", async () => {
	const count = 1000
	const part = SEARCH.part({ batch: await GPU_TEST.batch({ seed, systems: GPU_TEST.first(count) }), first: 0, count })
	const option = FACETS.find({ text: "starless" })[0]!
	expect(option.label).toBe("Rogue planet")
	const { systems, entities } = SEARCH.run({ systemCount: count, parts: [part], picks: FACETS.toggle({ picks: FACETS.none(), option: option.id }) })
	expect([...systems].sort((a, b) => a - b)).toEqual(indexes.filter((system) => system < count))
	expect(entities.every((entity) => entity === 0)).toBe(true)
})

test("a claimed rogue carries the system's name and its moons get names of their own", () => {
	const naming = NAMING.create({ galaxy: GALAXY.generate({ seed, shape: "spiral_2", size: "small" }), seed })
	const at = rogues.findIndex(({ moons }) => moons.count > 1)
	const system = NAMING.bodies({ naming, nation: 0, system: indexes[at]!, title: "Home", bodies: rogues[at]! })
	const [planet, ...moons] = entitiesOf(system).map((ref) => ENTITIES.designation({ ...ref, within: "Home" }))
	expect(planet).toBe("Home")
	expect(new Set([planet, ...moons]).size).toBe(moons.length + 1)
	expect(moons.some((name) => /^[IVXL]+$/.test(name))).toBe(false)
	const orbit = SYSTEM_STATS.entity({ system, entity: 1, within: "Home" }).find(({ label }) => label === "Orbit")!
	expect(orbit.inputs[0]!.value).toBe("Home (planet)")
})

test("about half the rocky rogues keep hydrogen air, which makes many of them warm enough for liquid water", () => {
	const rocky = rogues.filter(({ bodies }) => bodies.kind[0] !== PLANET.JOVIAN)
	const covered = rocky.filter(({ bodies }) => bodies.air[0] === ATMOSPHERE.GAS)
	const bare = rocky.filter((system) => !covered.includes(system))
	inRange({ value: covered.length / rocky.length, from: 0.38, to: 0.62 })
	const thawed = (systems: typeof rogues) => systems.filter(({ bodies }) => bodies.kelvin[0]! > 273).length / systems.length
	expect(thawed(covered)).toBeGreaterThan(0.25)
	expect(thawed(bare)).toBeLessThan(0.1)
	for (const { bodies } of covered) expect(bodies.liquid[0] === MAKEUP.MOLTEN).toBe(PLANET.TYPES[bodies.type[0]!] === "telluric")
	expect(covered.some(({ bodies }) => bodies.chemistry[0] === MAKEUP.WATER && bodies.water[0]! > 0 && bodies.kelvin[0]! > 273)).toBe(true)
})

test("hydrogen air holds in heat as published models of dark worlds found", () => {
	for (const [pressure, leaking] of [
		[1, 185],
		[10, 104],
		[100, 56],
	] as const) {
		const surface = leaking * CLIMATE.blanket({ air: ATMOSPHERE.GAS, pressure, gravity: 1 })
		inRange({ value: surface, from: 250, to: 300 })
	}
	expect(CLIMATE.blanket({ air: ATMOSPHERE.EXOTIC, pressure: 100, gravity: 1 })).toBe(1)
})

test("the temperature tooltip adds up to the average", () => {
	for (const system of rogues) {
		const { inputs } = SYSTEM_STATS.entity({ system, entity: 0, within: "AG" }).find(({ label }) => label === "Temperature")!
		const figures = inputs.map(({ value }) => Number(value.replace("−", "-").replace(/[^\d.-]/g, "")))
		const average = figures.pop()!
		expect(Math.abs(figures.reduce((sum, figure) => sum + figure, 0) - average)).toBeLessThanOrEqual(3)
	}
})
