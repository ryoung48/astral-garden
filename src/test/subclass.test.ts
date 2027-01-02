import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { MAKEUP } from "@/model/climate/makeup"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { BELTS } from "@/model/system/belts"
import { ENTITIES } from "@/model/system/entities"
import { CONDITION_STATS } from "@/model/system/stats/conditions"
import { SUBCLASS } from "@/model/system/subclass"
import { GPU_TEST } from "@/test/gpu"

const SYSTEMS = 1500
const found = (await GPU_TEST.systems({ seed: "subclasses", systems: GPU_TEST.first(SYSTEMS), homes: GPU_TEST.first(5) })).flatMap((system) =>
	Array.from({ length: ENTITIES.count(system) }, (_, entity) => ({ system, entity }))
		.filter((ref) => !ENTITIES.isStar(ref) && !ENTITIES.isBelt(ref))
		.map((ref) => {
			const { worlds, row } = ENTITIES.rowOf(ref)
			return { ref, world: ENTITIES.worldOf(ref), liquid: worlds.liquid[row]!, name: SUBCLASS.of(ref)?.name ?? null }
		}),
)
const named = (...names: string[]) => {
	const worlds = found.filter(({ name }) => name !== null && names.includes(name))
	expect(worlds.length).toBeGreaterThan(0)
	return worlds
}

test("stars and belts have no subclass", async () => {
	const [system] = await GPU_TEST.systems({ seed: "subclasses", systems: [0] })
	expect(SUBCLASS.of({ system, entity: 0 })).toBeNull()
	for (const body of system.belts.body.subarray(0, system.belts.count)) expect(SUBCLASS.of({ system, entity: system.stars.count + body })).toBeNull()
})

test("names that promise a sea match the sea that is there", () => {
	const seas = [
		[MAKEUP.WATER, named("Darwinian", "Gaian", "Continental", "Pelagic", "Promethean")],
		[MAKEUP.AMMONIA, named("Saganian", "Amunian", "Nunnic", "Burian")],
		[MAKEUP.METHANE, named("Asimovian", "Tartarian", "Teathic", "Atlan")],
	] as const
	for (const [chemistry, worlds] of seas) {
		for (const { world, liquid } of worlds) {
			expect(world.chemistry).toBe(chemistry)
			expect(liquid).toBeGreaterThan(0)
		}
	}
})

test("names that promise breathable air keep the promise", () => {
	for (const { world } of named("Continental", "Campian", "Pelagaian", "Eupelagic", "Euprometh")) expect(world.air).toBe(ATMOSPHERE.BREATHABLE)
})

test("giants named for their water list water vapor", () => {
	for (const { ref } of named("Poseidonic", "Brammian")) {
		const composition = CONDITION_STATS.of(ref)[0]!.inputs!.find(({ label }) => label === "Composition")!
		expect(composition.parts!.map(({ label }) => label)).toContain("Water vapor")
	}
})

test("close giants and tellurics are named for it", () => {
	for (const { ref } of named("Sokarian", "Osirian", "Junic", "Superjunic", "Phosphorian")) {
		expect(ORBIT.zone(ENTITIES.sunOf(ref))).toBe(ORBIT.EPISTELLAR)
	}
})

test("rogue planets are named for having no star, and nothing else is", () => {
	const rogues = ["Odyssian", "Kauketean", "Stevensian", "Hauhetean", "Nyxian"]
	for (const { ref } of named(...rogues)) expect(ENTITIES.isRogue(ref)).toBe(true)
	for (const { name } of found.filter(({ ref }) => ENTITIES.isRogue(ref))) expect(rogues).toContain(name)
})

test("carbon names only go to carbon worlds", () => {
	for (const { world } of named("Carbonian", "Lokian", "Idunnian", "Iapetean")) expect(world.material).toBe(PLANET.CARBON)
})

test("cereans are icy rockballs inside the snow line", () => {
	for (const { world } of named("Cerean")) {
		expect(world.material).toBe(PLANET.ICE)
		expect(world.kelvin).toBeGreaterThanOrEqual(BELTS.SNOW_KELVIN)
	}
})

test("about one vesperian in ten has chlorine seas, with air nobody can breathe", () => {
	const vesperians = found.filter(({ world }) => PLANET.TYPES[world.type] === "vesperian")
	const chlorine = vesperians.filter(({ world }) => world.chemistry === MAKEUP.CHLORINE)
	expect(chlorine.length / vesperians.length).toBeGreaterThan(0.05)
	expect(chlorine.length / vesperians.length).toBeLessThan(0.15)
	for (const { world } of chlorine) expect(world.air).not.toBe(ATMOSPHERE.BREATHABLE)
	for (const { world } of named("Chlorvesper")) expect(world.chemistry).toBe(MAKEUP.CHLORINE)
})
