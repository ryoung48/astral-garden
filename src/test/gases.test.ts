import { expect, test } from "vitest"
import { ATMOSPHERE } from "@/model/atmosphere"
import { MAKEUP } from "@/model/climate/makeup"
import { GASES } from "@/model/gases"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"

const ROCK = PLANET.MATERIALS.indexOf("rock and metal")
const plain = {
	material: ROCK,
	thickness: 3,
	oddity: 0,
	hazards: 0,
	life: 0,
	age: 4.5,
	chemistry: 0,
	liquid: 0,
	water: 0,
}
const EARTH = {
	...plain,
	type: PLANET.type("tectonic"),
	diameter: 12_742,
	mass: 1,
	air: ATMOSPHERE.BREATHABLE,
	pressure: 1,
	greenhouse: 0.6,
	chemistry: MAKEUP.WATER,
	liquid: 7,
	water: 0.71,
	kelvin: 288,
	warmth: 279,
	life: 10,
}
const MARS = { ...plain, type: 1, diameter: 6779, mass: 0.107, air: ATMOSPHERE.TRACE, pressure: 0.006, greenhouse: 0.05, kelvin: 210, warmth: 226 }
const VENUS = {
	...plain,
	type: PLANET.type("telluric"),
	diameter: 12_104,
	mass: 0.815,
	air: ATMOSPHERE.INSIDIOUS,
	pressure: 92,
	greenhouse: 50,
	kelvin: 737,
	warmth: 328,
}
const TITAN = {
	...plain,
	type: PLANET.type("geo-cyclic"),
	diameter: 5150,
	mass: 0.0225,
	air: ATMOSPHERE.EXOTIC,
	pressure: 1.45,
	greenhouse: 0.6,
	chemistry: MAKEUP.METHANE,
	liquid: 1,
	water: 0.1,
	kelvin: 94,
	warmth: 90,
}
const JUPITER = {
	...plain,
	type: PLANET.type("jovian"),
	diameter: 139_820,
	mass: 318,
	air: ATMOSPHERE.GAS,
	thickness: 8,
	pressure: 1000,
	greenhouse: 1.7,
	kelvin: 165,
	warmth: 122,
}

const main = (world: typeof EARTH) => GASES.ranked(GASES.mix(world)).map((gas) => GASES.FORMULAS[gas])

test("known worlds get the gases they really have", () => {
	expect(main(EARTH).slice(0, 2)).toEqual(["N₂", "O₂"])
	expect(main(MARS)[0]).toBe("CO₂")
	expect(main(VENUS)[0]).toBe("CO₂")
	expect(main(TITAN)[0]).toBe("N₂")
	expect(main(JUPITER).slice(0, 2)).toEqual(["H₂", "He"])
})

test("giants hold water vapor only inside the snow line", () => {
	const steam = (warmth: number) => GASES.mix({ ...JUPITER, warmth })[GASES.STEAM]!
	expect(steam(200)).toBeGreaterThan(0)
	expect(steam(JUPITER.warmth)).toBe(0)
})

test("toxic and flammable air counts as a gas mix, except that exotic air must roll it or burn", () => {
	const hazards = (world: typeof EARTH) => {
		const dangers = GASES.dangers({ ...world, shares: GASES.mix(world) })
		return GASES.hazardsIn({ ...dangers, air: world.air, hazards: world.hazards })
	}
	expect(hazards(EARTH)).toBe(0)
	expect(hazards({ ...EARTH, hazards: ATMOSPHERE.SULPHUR })).toBe(ATMOSPHERE.SULPHUR)
	expect(hazards({ ...EARTH, air: ATMOSPHERE.CORROSIVE })).toBe(ATMOSPHERE.GAS_MIX)
	expect(hazards({ ...EARTH, air: ATMOSPHERE.INSIDIOUS })).toBe(ATMOSPHERE.GAS_MIX)
	const exotic = { ...EARTH, air: ATMOSPHERE.EXOTIC, pressure: 5 }
	expect(GASES.dangers({ ...exotic, shares: GASES.mix(exotic) }).toxic.length).toBeGreaterThan(0)
	expect(hazards(exotic)).toBe(0)
	expect(hazards({ ...exotic, hazards: ATMOSPHERE.GAS_MIX })).toBe(ATMOSPHERE.GAS_MIX)
	const burning = new Float64Array(GASES.NAMES.length)
	burning[GASES.OXYGEN] = 0.2
	burning[GASES.FORMULAS.indexOf("CH₄")] = 0.1
	const fire = GASES.dangers({ air: ATMOSPHERE.EXOTIC, pressure: 1, shares: burning })
	expect(GASES.hazardsIn({ ...fire, air: ATMOSPHERE.EXOTIC, hazards: 0 })).toBe(ATMOSPHERE.GAS_MIX)
})

test("carbon worlds swap carbon dioxide for methane", () => {
	const plainAir = { ...EARTH, air: ATMOSPHERE.EXOTIC }
	const methane = (material: number) => GASES.mix({ ...plainAir, material })[GASES.FORMULAS.indexOf("CH₄")]!
	expect(methane(PLANET.CARBON)).toBeGreaterThan(0.1)
	expect(methane(ROCK)).toBeLessThan(0.05)
})

test("rare gases appear where they belong, and never in breathable air", () => {
	const shareOf = (world: typeof EARTH, formula: (typeof GASES.FORMULAS)[number]) => GASES.mix(world)[GASES.FORMULAS.indexOf(formula)]!
	const exotic = { ...EARTH, air: ATMOSPHERE.EXOTIC }
	const insidious = { ...EARTH, air: ATMOSPHERE.INSIDIOUS }
	expect(shareOf({ ...exotic, material: PLANET.CARBON }, "HCN")).toBeGreaterThan(0)
	expect(shareOf(insidious, "HF")).toBeGreaterThan(0)
	expect(shareOf({ ...EARTH, air: ATMOSPHERE.CORROSIVE }, "HF")).toBe(0)
	expect(shareOf(VENUS, "H₂SO₄")).toBeGreaterThan(0)
	expect(shareOf(TITAN, "C₂H₆")).toBeGreaterThan(0)
	expect(shareOf({ ...exotic, liquid: MAKEUP.MOLTEN, kelvin: 1800 }, "Na")).toBeGreaterThan(0.01)
	for (const formula of ["HCN", "HF", "H₂SO₄", "C₂H₆", "Na"] as const) expect(shareOf(EARTH, formula)).toBe(0)
})

test("every mix adds up, and only breathable air holds much oxygen", () => {
	let broken = 0
	for (let index = 0; index < 2000; index++) {
		const system = SYSTEM.generate({ seed: "starreach", system: index })
		for (let entity = system.stars.count; entity < ENTITIES.count(system); entity++) {
			const ref = { system, entity }
			if (ENTITIES.isBelt(ref)) continue
			const moon = ENTITIES.isMoon(ref)
			const worlds = moon ? system.moons : system.bodies
			const row = moon ? ENTITIES.moonOf(ref) : ENTITIES.bodyOf(ref)
			if (worlds.air[row] === ATMOSPHERE.VACUUM) continue
			const sun = ENTITIES.sunOf(ref)
			const at = (column: ArrayLike<number>) => column[row]!
			const shares = GASES.mix({
				age: sun.age,
				warmth: ORBIT.kelvin(sun),
				type: at(worlds.type),
				material: at(worlds.material),
				diameter: at(worlds.diameter),
				mass: at(worlds.mass),
				air: at(worlds.air),
				thickness: at(worlds.thickness),
				oddity: at(worlds.oddity),
				hazards: at(worlds.hazards),
				pressure: at(worlds.pressure),
				greenhouse: at(worlds.greenhouse),
				chemistry: at(worlds.chemistry),
				liquid: at(worlds.liquid),
				water: at(worlds.water),
				kelvin: at(worlds.kelvin),
				life: at(worlds.life),
			})
			const oxygen = shares[GASES.OXYGEN]!
			const clean = worlds.air[row] === ATMOSPHERE.BREATHABLE && worlds.hazards[row] === 0
			const { toxic, flammable } = GASES.dangers({ shares, air: worlds.air[row]!, pressure: worlds.pressure[row]! })
			if (clean && toxic.length + flammable.length > 0) broken++
			if (!(Math.abs(shares.reduce((sum, share) => sum + share, 0) - 1) < 1e-6) || shares.some((share) => !(share >= 0))) broken++
			if (worlds.air[row] === ATMOSPHERE.BREATHABLE && oxygen * worlds.pressure[row]! < 0.03) broken++
			if (worlds.air[row] !== ATMOSPHERE.BREATHABLE && oxygen > 0.3) broken++
		}
	}
	expect(broken).toBe(0)
})

test("air freezes onto the coldest worlds instead of leaving full pressure of helium", () => {
	let bare = 0
	let broken = 0
	for (let index = 0; index < 150; index++) {
		const system = SYSTEM.generate({ seed: "garden", system: index })
		for (const worlds of [system.bodies, system.moons]) {
			for (let row = 0; row < worlds.count; row++) {
				const air = worlds.air[row]!
				if (air === ATMOSPHERE.GAS || worlds.kind[row] === PLANET.BELT) continue
				if (air === ATMOSPHERE.VACUUM && worlds.pressure[row]! >= 0.001) broken++
				if (air === ATMOSPHERE.TRACE && worlds.pressure[row]! >= 0.1) broken++
				if (air > ATMOSPHERE.TRACE && worlds.pressure[row]! < 0.1) broken++
				if (worlds.kelvin[row]! < 30 && worlds.pressure[row]! < 0.1) bare++
			}
		}
	}
	expect(broken).toBe(0)
	expect(bare).toBeGreaterThan(0)
})

test("a frozen nitrogen world keeps only its vapor, and a temperate one keeps everything", () => {
	const bars = GASES.partials(TITAN)
	const all = bars.reduce((sum, bar) => sum + bar, 0)
	expect(all).toBeCloseTo(TITAN.pressure, 5)
	expect(GASES.unfrozen({ bars: GASES.partials(EARTH), kelvin: EARTH.kelvin })).toBeCloseTo(1, 1)
	expect(GASES.unfrozen({ bars, kelvin: 35 })).toBeLessThan(all * 0.1)
})
