import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { MAKEUP } from "@/model/climate/makeup"
import { PLANET } from "@/model/planet"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import { TIDES } from "@/model/tides"
import { SURFACES } from "@/ui/art/surfaces"

const worlds = Array.from({ length: 400 }, (_, index) => SYSTEM.generate({ seed: "surfaces", system: index })).flatMap((system) =>
	Array.from({ length: ENTITIES.count(system) }, (_, entity) => ({ system, entity }))
		.filter((ref) => !ENTITIES.isStar(ref) && !ENTITIES.isBelt(ref))
		.map((ref) => ENTITIES.worldOf(ref)),
)
const drawn = worlds.map((world) => ({ world, params: SURFACES.request({ world, rings: null, light: 0, radius: 10 }) }))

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
	const frost = (thaw: number) => SURFACES.request({ world: { ...world, thaw }, rings: null, light: 0, radius: 10 }).dials.frost!
	expect(frost(-30)).toBeLessThan(frost(0))
	expect(frost(0)).toBeLessThan(frost(20))
})

test("methane seas are not drawn as water", () => {
	const world = worlds.find(({ type }) => PLANET.TYPES[type] === "oceanic")!
	const sea = (chemistry: (typeof MAKEUP.CHEMISTRIES)[number]) =>
		SURFACES.request({ world: { ...world, chemistry: MAKEUP.CHEMISTRIES.indexOf(chemistry) }, rings: null, light: 0, radius: 10 }).colors.water
	expect(sea("methane")).not.toEqual(sea("water"))
})

test("faster spin gives helians more bands, and heat changes their sky", () => {
	const world = worlds.find(({ type }) => PLANET.TYPES[type] === "helian")!
	const draw = (change: Partial<typeof world>) => SURFACES.request({ world: { ...world, ...change }, rings: null, light: 0, radius: 10 })
	expect(draw({ day: 12 }).dials.bands).toBeGreaterThan(draw({ day: 60 }).dials.bands!)
	const skies = [1000, 500, 300, 190, 100, 40].map((kelvin) => draw({ kelvin }).colors.ramp!.join())
	expect(new Set(skies).size).toBe(skies.length)
})

test("geo-cyclics change with their air and geo-tidals with their liquid", () => {
	const palette = (look: string, change: Partial<(typeof worlds)[number]>) => {
		const world = worlds.find(({ type }) => PLANET.TYPES[type] === look)!
		return SURFACES.request({ world: { ...world, ...change }, rings: null, light: 0, radius: 10 }).colors.ramp!.join()
	}
	expect(palette("geo-cyclic", { air: ATMOSPHERE.TRACE })).not.toBe(palette("geo-cyclic", { air: ATMOSPHERE.EXOTIC }))
	const liquids = (["water", "ammonia", "methane"] as const).map((name) => palette("geo-tidal", { surface: 90, chemistry: MAKEUP.CHEMISTRIES.indexOf(name) }))
	expect(new Set(liquids).size).toBe(liquids.length)
})

test("carbon worlds are darker than others of their type", () => {
	const world = worlds.find(({ type }) => PLANET.TYPES[type] === "arid")!
	const brightness = (material: number) => {
		const [red, green, blue] = [1, 3, 5].map((at) =>
			Number.parseInt(SURFACES.request({ world: { ...world, material }, rings: null, light: 0, radius: 10 }).colors.ramp![1]!.slice(at, at + 2), 16),
		)
		return red! + green! + blue!
	}
	expect(brightness(PLANET.CARBON)).toBeLessThan(brightness(PLANET.MATERIALS.indexOf("mostly rock")) / 2)
})

test("lava follows day side heat on jani-lithics and tidal heat on hebeans", () => {
	const heat = (look: string, change: Partial<(typeof worlds)[number]>) => {
		const world = worlds.find(({ type }) => PLANET.TYPES[type] === look)!
		return SURFACES.request({ world: { ...world, ...change }, rings: null, light: 0, radius: 10 }).dials.heat!
	}
	expect(heat("jani-lithic", { hottest: 800 })).toBe(0)
	expect(heat("jani-lithic", { hottest: 2000 })).toBe(1)
	expect(heat("hebean", { heat: 5 })).toBe(0)
	expect(heat("hebean", { heat: 50 })).toBeLessThan(heat("hebean", { heat: 500 }))
})

test("gas giants change color with temperature", () => {
	const world = worlds.find(({ type }) => PLANET.TYPES[type] === "jovian")!
	const ramps = [40, 120, 210, 300, 420, 620, 860, 1100, 1450, 2100].map((kelvin) =>
		SURFACES.request({ world: { ...world, kelvin }, rings: null, light: 0, radius: 10 }).colors.ramp!.join(),
	)
	expect(new Set(ramps).size).toBe(ramps.length)
})

test("rings are never seen exactly edge on", () => {
	const rings = { tier: 2, tint: 0, inner: 1.5, outer: 2, reach: 2, opacity: 0.5 }
	expect(worlds.every((world) => Math.abs(SURFACES.request({ world, rings, light: 0, radius: 10 }).nod) >= 0.2)).toBe(true)
})

test("magma worlds lose their lava as the crust forms", () => {
	const world = { ...worlds.find(({ type }) => PLANET.TYPES[type] === "tectonic")!, type: PLANET.type("proto-terrestrial"), age: 0.01 }
	const stage = (crusted: number) => SURFACES.request({ world: { ...world, crusted }, rings: null, light: 0, radius: 10 }).dials
	expect(stage(0.05).flood).toBeGreaterThan(stage(0.3).flood!)
	expect(stage(0.9).flood).toBe(0)
	expect(stage(0.4).plates).toBeGreaterThan(stage(0.02).plates!)
	expect(stage(0.9).heat).toBeLessThan(stage(0.05).heat!)
})

test("only young systems get young looks", () => {
	const world = { ...worlds.find(({ type }) => PLANET.TYPES[type] === "arid")!, water: 0, crusted: 2 }
	const kind = (age: number) => SURFACES.request({ world: { ...world, age }, rings: null, light: 0, radius: 10 }).kind
	expect(kind(0.05)).toBe("molten")
	expect(kind(4)).toBe("living")
})

test("land below freezing is icy even where the sea stays liquid", () => {
	const world = { ...worlds.find(({ type }) => PLANET.TYPES[type] === "arid")!, lock: TIDES.FREE, surface: 211, water: 0.28 }
	const dials = (chemistry: (typeof MAKEUP.CHEMISTRIES)[number], thaw: number) =>
		SURFACES.request({ world: { ...world, chemistry: MAKEUP.CHEMISTRIES.indexOf(chemistry), thaw }, rings: null, light: 0, radius: 10 }).dials
	const ammonia = dials("ammonia", 16)
	expect(ammonia.hoar).toBeLessThan(ammonia.frost!)
	const water = dials("water", 211 - 273.15)
	expect(water.hoar).toBe(water.frost)
	expect(ammonia.hoar).toBe(water.hoar)
})

test("only asteroids are craggy, and their long side is never seen end on", () => {
	const craggy = drawn.filter(({ params }) => params.kind === "craggy")
	expect(craggy.length).toBeGreaterThan(100)
	expect(drawn.every(({ world, params }) => (PLANET.TYPES[world.type] === "asteroid") === (params.kind === "craggy"))).toBe(true)
	expect(craggy.every(({ params }) => Math.abs(params.spin) < Math.PI / 3)).toBe(true)
})
