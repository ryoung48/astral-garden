import { expect, test } from "vitest"
import { MAKEUP } from "@/model/climate/makeup"
import { PLANET } from "@/model/planet"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import { TIDES } from "@/model/tides"
import { SURFACES } from "@/ui/art/surfaces"

const worlds = Array.from({ length: 400 }, (_, index) => SYSTEM.generate({ seed: "surfaces", system: index })).flatMap((system) =>
	Array.from({ length: ENTITIES.count(system) }, (_, entity) => ({ system, entity }))
		.filter((ref) => !ENTITIES.isStar(ref) && !ENTITIES.isBelt(ref))
		.map(ENTITIES.worldOf),
)
const drawn = worlds.map((world) => ({ world, params: SURFACES.request({ world, light: 0, radius: 10 }) }))

test("every world can be drawn from its own values", () => {
	const broken = drawn.filter(({ params }) =>
		[...Object.values(params.dials), params.lean, params.nod, params.air?.depth ?? 0].some((value) => !Number.isFinite(value)),
	)
	expect(broken).toEqual([])
})

test("seas cover the share of the world that the climate says", () => {
	const living = drawn.filter(({ params }) => params.kind === "living")
	expect(living.length).toBeGreaterThan(100)
	expect(living.every(({ world, params }) => params.dials.sea === world.water)).toBe(true)
})

test("only worlds locked to their star keep one face lit", () => {
	expect(drawn.every(({ world, params }) => params.locked === (world.lock === TIDES.STAR))).toBe(true)
})

test("colder worlds carry more ice", () => {
	const world = worlds.find(({ type, lock }) => PLANET.TYPES[type] === "tectonic" && lock === TIDES.FREE)!
	const frost = (thaw: number) => SURFACES.request({ world: { ...world, thaw }, light: 0, radius: 10 }).dials.frost!
	expect(frost(-30)).toBeLessThan(frost(0))
	expect(frost(0)).toBeLessThan(frost(20))
})

test("methane seas are not drawn as water", () => {
	const world = worlds.find(({ type }) => PLANET.TYPES[type] === "oceanic")!
	const sea = (chemistry: (typeof MAKEUP.CHEMISTRIES)[number]) =>
		SURFACES.request({ world: { ...world, chemistry: MAKEUP.CHEMISTRIES.indexOf(chemistry) }, light: 0, radius: 10 }).colors.water
	expect(sea("methane")).not.toEqual(sea("water"))
})
