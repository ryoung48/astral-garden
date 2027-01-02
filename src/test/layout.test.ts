import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { CLIMATE } from "@/model/climate"
import { PLANET } from "@/model/planet"
import { RINGS } from "@/model/rings"
import { STAR } from "@/model/star"
import type { Stars } from "@/model/star/types"
import { SYSTEM } from "@/model/system"
import { DEPOSITS } from "@/model/system/deposits"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STARS } from "@/model/system/stars"
import { SYSTEM_STATS } from "@/model/system/stats"
import { SURVEY } from "@/model/system/survey"
import type { System } from "@/model/system/types"
import { YOUTH } from "@/model/youth"
import { SYSTEMS } from "@/test/systems"
import { RESOURCE_ART } from "@/ui/art/resources"
import { STAT_COLOR } from "@/ui/components/stat-color"
import { LAYOUT } from "@/ui/system/layout"
import { TAGS } from "@/ui/system/tags"

const SLOW_MS = 15_000
const seed = "starreach"
const young = Array.from({ length: 6000 }, (_, system) => system).filter((system) => YOUTH.isYoung(stageOf(SYSTEM_STARS.roll({ seed, system }))))
const systems = [...SYSTEMS.first({ seed, count: 1000 }), ...young.map((system) => SYSTEM.generate({ seed, system }))]
const described = systems.flatMap((system) =>
	Array.from({ length: ENTITIES.count(system) }, (_, entity) => {
		const ref = { system, entity }
		return { ref, isWorld: !ENTITIES.isStar(ref) && !ENTITIES.isBelt(ref), stats: SYSTEM_STATS.entity({ ...ref, within: "AG 000-00" }) }
	}),
)
const worlds = described.filter(({ isWorld }) => isWorld)

function rowsOf(system: System) {
	return Array.from({ length: ENTITIES.count(system) }, (_, entity) =>
		RESOURCE_ART.row({ amounts: DEPOSITS.of({ system, entity }), score: SURVEY.habitability({ system, entity }) }),
	)
}

function stageOf(stars: Stars) {
	return { protostar: STAR.isProtostar({ stars, star: 0 }), primordial: STAR.isPrimordial({ stars, star: 0 }) }
}

function orbitsInDisk({ system, moon, planet }: { system: System; moon: number; planet: number }): boolean {
	if (!ENTITIES.isMoon({ system, entity: moon }) || ENTITIES.hostOf({ system, entity: moon }) !== planet) return false
	return ENTITIES.ringsOf({ system, entity: planet })?.tier === RINGS.DISK
}

test("no two bodies in a system diagram overlap, rings included, except moons inside a young giant's disk", () => {
	let overlapping = 0
	for (const [index, system] of systems.entries()) {
		const { count, x, y, radius, span } = LAYOUT.build({ system, index })
		const discs = Array.from({ length: count }, (_, entity) => entity).filter((entity) => !ENTITIES.isBelt({ system, entity }))
		for (const a of discs) {
			for (const b of discs) {
				if (a >= b || orbitsInDisk({ system, moon: b, planet: a })) continue
				if (Math.hypot(x[a]! - x[b]!, y[a]! - y[b]!) < radius[a]! * span[a]! + radius[b]! * span[b]!) overlapping++
			}
		}
	}
	expect(overlapping).toBe(0)
})

test("only planets that share a belt's orbit sit on it, with their moons", () => {
	let crossing = 0
	for (const [index, system] of systems.entries()) {
		const { count, x, y, radius, orbit } = LAYOUT.build({ system, index })
		for (let belt = 0; belt < count; belt++) {
			if (!ENTITIES.isBelt({ system, entity: belt })) continue
			for (let entity = 0; entity < count; entity++) {
				if (ENTITIES.isBelt({ system, entity })) continue
				const planet = ENTITIES.isMoon({ system, entity }) ? ENTITIES.hostOf({ system, entity }) : entity
				if (orbit[planet] === orbit[belt] && ENTITIES.hostOf({ system, entity: planet }) === ENTITIES.hostOf({ system, entity: belt })) continue
				const distance = Math.hypot(x[entity]! - x[belt]!, y[entity]! - y[belt]!)
				if (Math.abs(distance - orbit[belt]!) < radius[entity]! + radius[belt]!) crossing++
			}
		}
	}
	expect(crossing).toBe(0)
})

test("every body has its own name and a place in the list", () => {
	let broken = 0
	for (const system of systems) {
		const entities = Array.from({ length: ENTITIES.count(system) }, (_, entity) => ({ system, entity }))
		const names = entities.map(ENTITIES.name)
		if (new Set(names).size !== entities.length) broken++
		if (!names.every((name) => /^(Star( [A-Z])?|Planet|[IVXL]+|([A-Z]{0,2}[b-z]( [IVXL]+| L[45](-\d)?|-\d+)?)|([A-Z]{1,2} )?Belt \d+(-\d)?)$/.test(name)))
			broken++
		if (ENTITIES.listed({ system, entity: 0 }).length !== entities.length) broken++
	}
	expect(broken).toBe(0)
})

test(
	"every stat is readable and has distinct inputs",
	() => {
		let broken = 0
		for (const stats of [...systems.map(SYSTEM_STATS.overview), ...described.map(({ stats }) => stats)]) {
			if (/NaN|undefined|Infinity/.test(JSON.stringify(stats))) broken++
			for (const { inputs } of stats) if (inputs.length === 0 || new Set(inputs.map(({ label }) => label)).size !== inputs.length) broken++
		}
		expect(broken).toBe(0)
	},
	SLOW_MS,
)

test("the details tab lists the chosen lines in order and the size tooltip stays short", () => {
	const chosen = ["Orbit", "Collision", "Size", "Atmosphere", "Temperature", "Hydrosphere", "Seismology", "Life", "Habitability", "Resources"]
	const sizes = ["Diameter", "Mass", "Volume", "Density", "Gravity", "Composition"]
	let broken = 0
	for (const { ref, stats } of worlds) {
		const expected = chosen.filter((label) =>
			label === "Collision" ? ENTITIES.collisionOf(ref) !== null : label !== "Seismology" || ENTITIES.worldOf(ref).kind !== PLANET.JOVIAN,
		)
		const shown = stats.find(({ label }) => label === "Size")!.inputs.map(({ label }) => label)
		if (stats.map(({ label }) => label).join() !== expected.join() || shown.join() !== sizes.join()) broken++
	}
	expect(broken).toBe(0)
})

test("the atmosphere line names its type, and the tooltip gives its thickness", () => {
	const lines = new Set<string>()
	const inputs = new Set<string>()
	for (const { stats } of worlds) {
		const air = stats.find(({ label }) => label === "Atmosphere")!
		lines.add(air.value)
		for (const { label } of air.inputs) inputs.add(label)
	}
	const airs: string[] = ATMOSPHERE.AIRS.map((air) => air.charAt(0).toUpperCase() + air.slice(1))
	for (const line of ["Vacuum", "Trace", "Exotic", "Gas"]) expect(lines).toContain(line)
	for (const line of lines) expect(airs).toContain(line)
	expect([...inputs].sort()).toEqual(["Composition", "Hazards", "Oddity", "Pressure", "Thickness"])
})

test(
	"every planet and moon line has a swatch and every swatch has a color",
	() => {
		const bad: string[] = []
		for (const { isWorld, stats } of described) {
			for (const stat of stats) {
				if (isWorld && !stat.tint) bad.push(stat.label)
				for (const { label, tint } of [stat, ...stat.inputs, ...stat.inputs.flatMap(({ parts }) => parts ?? [])]) {
					if (tint && !/^(#[0-9a-f]{6}|hsl\([\d.]+ \d+% [\d.]+%\))$/.test(STAT_COLOR.css(tint))) bad.push(`${label} ${JSON.stringify(tint)}`)
				}
			}
		}
		expect(bad).toEqual([])
	},
	SLOW_MS,
)

test("arid, oceanic and tectonic worlds freeze only where even the hottest season is below freezing", () => {
	let frozen = 0
	let wrong = 0
	for (const system of systems) {
		for (let entity = system.stars.count; entity < ENTITIES.count(system); entity++) {
			const ref = { system, entity }
			const world = ENTITIES.worldOf(ref)
			const moon = ENTITIES.isMoon(ref)
			const hottest = moon ? system.moons.hottest[ENTITIES.moonOf(ref)]! : system.bodies.hottest[ENTITIES.bodyOf(ref)]!
			const expected = ["arid", "oceanic", "tectonic"].includes(PLANET.TYPES[world.type]!) && hottest < CLIMATE.FREEZING[world.chemistry]!
			if (world.frozen !== expected) wrong++
			if (world.frozen) frozen++
		}
	}
	expect(wrong).toBe(0)
	expect(frozen).toBeGreaterThan(0)
})

test("every star is labeled when the whole system is in view", () => {
	let missing = 0
	for (const [index, system] of systems.entries()) {
		const layout = LAYOUT.build({ system, index })
		const { left, right, top, bottom } = layout.bounds
		const unit = Math.max(right - left, bottom - top) / 850
		const names = Array.from({ length: layout.count }, (_, entity) =>
			ENTITIES.isStar({ system, entity }) ? ENTITIES.designation({ system, entity, within: "AG 000-00" }) : ENTITIES.name({ system, entity }),
		)
		const tagged = new Set(TAGS.place({ system, layout, names, rows: rowsOf(system), selected: 0, unit }).names.map(({ entity }) => entity))
		for (let star = 0; star < system.stars.count; star++) if (!tagged.has(star)) missing++
	}
	expect(missing).toBe(0)
})

test("every body in the list sits under the rows that reveal it", () => {
	let broken = 0
	for (const system of systems) {
		for (const entity of ENTITIES.listed({ system, entity: 0 })) {
			const above = ENTITIES.above({ system, entity })
			if (above.length > 0 && !ENTITIES.below({ system, entity: above.at(-1)! }).includes(entity)) broken++
			if (ENTITIES.isMoon({ system, entity }) && above.at(-1) !== ENTITIES.hostOf({ system, entity })) broken++
		}
	}
	expect(broken).toBe(0)
})
