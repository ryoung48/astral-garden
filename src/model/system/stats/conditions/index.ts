import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import { GASES } from "@/model/gases"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { AirParams, ConditionRow, ConditionStats, TemperatureParams } from "@/model/system/stats/conditions/types"
import { STAT } from "@/shared/stat"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const MAIN_GASES = 2
const LEAST_MAIN_SHARE = 0.005
const LEAST_SHARE = 0.001
const SPECIAL_SURFACES = { [MAKEUP.DEEP]: "Deep ocean", [MAKEUP.MOLTEN]: "Molten", [MAKEUP.CORE]: "No surface" }

function _climate({ hottest, coldest }: { hottest: number; coldest: number }): string {
	const boils = CLIMATE.BOILING[MAKEUP.WATER]!
	const freezes = CLIMATE.FREEZING[MAKEUP.WATER]!
	if (hottest < freezes) return "Below water's freezing point all year."
	if (coldest > boils) return "Above water's normal boiling point all year."
	if (coldest < freezes) return hottest > boils ? "Swings from freezing to past water's normal boiling point." : "Freezes for part of the year."
	return hottest > boils ? "Passes water's normal boiling point for part of the year." : "Stays between water's freezing and boiling points all year."
}

function _temperature({ worlds, row, warmth, eccentricity }: TemperatureParams): Stat {
	const albedo = worlds.albedo[row]!
	const greenhouse = worlds.greenhouse[row]!
	const hottest = worlds.hottest[row]!
	const coldest = worlds.coldest[row]!
	const absorbed = warmth * (1 - albedo) ** 0.25
	const trapped = absorbed * (1 + greenhouse) ** 0.25
	return {
		label: "Temperature",
		value: UNITS.celsius(worlds.kelvin[row]!),
		note: `The surface average over the whole world and year. ${_climate({ hottest, coldest })}`,
		inputs: [
			{ label: "Bare rock in this starlight", value: UNITS.celsius(warmth) },
			{ label: `Light reflected, ${TEXT.percent(albedo)}`, value: UNITS.warming(absorbed - warmth) },
			{ label: `Greenhouse, × ${TEXT.figure(1 + greenhouse)}`, value: UNITS.warming(trapped - absorbed) },
			{
				label: worlds.liquid[row] === MAKEUP.MOLTEN ? "Molten rock and seismic heat" : "Seismic heat",
				value: UNITS.warming(worlds.kelvin[row]! - trapped),
			},
			{ label: "Seismic activity", value: TEXT.figure(worlds.heat[row]! + worlds.surge[row]!) },
			{ label: "Hottest season", value: UNITS.celsius(hottest) },
			{ label: "Coldest season", value: UNITS.celsius(coldest) },
			{ label: "Seasons from axial tilt", value: UNITS.degrees(worlds.tilt[row]!) },
			{ label: "Seasons from eccentricity", value: TEXT.figure(eccentricity) },
			{ label: "Day and night, one turn", value: UNITS.hours(worlds.day[row]!) },
			{ label: "Evened out by sea", value: TEXT.percent(worlds.water[row]!) },
			{ label: "Evened out by air", value: UNITS.bar(worlds.pressure[row]!) },
		],
	}
}

function _air({ worlds, row, warmth, age }: AirParams): Stat {
	const pressure = worlds.pressure[row]!
	const thickness = { label: "Thickness", value: TEXT.capitalize(ATMOSPHERE.THICKNESSES[worlds.thickness[row]!]!) }
	const kind = TEXT.capitalize(ATMOSPHERE.AIRS[worlds.air[row]!]!)
	const bulk = { diameter: worlds.diameter[row]!, mass: worlds.mass[row]! }
	const shares = GASES.mix({
		...bulk,
		warmth,
		age,
		pressure,
		type: worlds.type[row]!,
		material: worlds.material[row]!,
		air: worlds.air[row]!,
		thickness: worlds.thickness[row]!,
		oddity: worlds.oddity[row]!,
		hazards: worlds.hazards[row]!,
		greenhouse: worlds.greenhouse[row]!,
		chemistry: worlds.chemistry[row]!,
		liquid: worlds.liquid[row]!,
		water: worlds.water[row]!,
		kelvin: worlds.kelvin[row]!,
		life: worlds.life[row]!,
	})
	const dangers = GASES.dangers({ shares, pressure, air: worlds.air[row]! })
	const hazards = ATMOSPHERE.hazardNames(GASES.hazardsIn({ ...dangers, hazards: worlds.hazards[row]! }))
	const named = (found: number[]) => found.map((gas) => GASES.FORMULAS[gas]).join(", ")
	const gases = GASES.ranked(shares).filter((gas) => shares[gas]! >= LEAST_SHARE)
	return STAT.fold({
		stat: {
			label: "Atmosphere",
			value:
				gases
					.slice(0, MAIN_GASES)
					.filter((gas) => shares[gas]! >= LEAST_MAIN_SHARE)
					.map((gas) => `${GASES.FORMULAS[gas]} ${TEXT.percent(shares[gas]!)}`)
					.join(", ") || "None",
			inputs: [
				...gases.map((gas) => ({ label: TEXT.capitalize(GASES.NAMES[gas]!), value: `${TEXT.figure(shares[gas]! * 100)}%` })),
				{ label: "Made of", value: TEXT.capitalize(PLANET.MATERIALS[worlds.material[row]!]!) },
				{ label: "Escape speed", value: UNITS.kilometersPerSecond(GASES.escapeSpeed(bulk)) },
				{ label: "Bare-rock warmth", value: UNITS.celsius(warmth) },
				{ label: "Temperature", value: UNITS.celsius(worlds.kelvin[row]!) },
				{ label: "Pressure", value: UNITS.bar(pressure) },
				{ label: "Greenhouse", value: `× ${TEXT.figure(1 + worlds.greenhouse[row]!)}` },
				{ label: "Sea cover", value: TEXT.percent(worlds.water[row]!) },
				{ label: "Life", value: TEXT.capitalize(BIOSPHERE.STAGES[worlds.life[row]!]!) },
				{ label: "System age", value: UNITS.billionYears(age) },
			],
		},
		related: [
			{
				label: "Air type",
				value: kind,
				inputs: [
					thickness,
					...(worlds.oddity[row] ? [{ label: "Oddity", value: TEXT.capitalize(ATMOSPHERE.ODDITIES[worlds.oddity[row]!]!) }] : []),
					{ label: "Hazards", value: hazards.length > 0 ? TEXT.capitalize(hazards.join(", ")) : "None" },
					...(dangers.toxic.length > 0 ? [{ label: "Toxic gases", value: named(dangers.toxic) }] : []),
					...(dangers.flammable.length > 0 ? [{ label: "Burns with oxygen", value: named(dangers.flammable) }] : []),
				],
			},
			{
				label: "Pressure",
				value: UNITS.bar(pressure),
				inputs: [{ label: "Air type", value: kind }, thickness, { label: "Earth", value: UNITS.bar(1) }],
			},
		],
	})
}

function _water({ worlds, row }: ConditionRow): Stat {
	const liquid = worlds.liquid[row]!
	const special = SPECIAL_SURFACES[liquid]
	const chemistry = worlds.chemistry[row]!
	const name = TEXT.capitalize(chemistry === MAKEUP.AMMONIA || chemistry === MAKEUP.METHANE ? MAKEUP.CHEMISTRIES[chemistry]! : "water")
	const freezing = CLIMATE.FREEZING[chemistry]!
	const state = worlds.coldest[row]! >= freezing ? "Liquid" : worlds.hottest[row]! < freezing ? "Ice" : "Ice and liquid"
	const dry = worlds.water[row] === 0
	const liquidInVacuum = worlds.air[row]! <= ATMOSPHERE.TRACE && state !== "Ice"
	return {
		label: "Hydrosphere",
		value: special ?? `${TEXT.percent(worlds.water[row]!)} ${name.toLowerCase()}`,
		inputs: [
			{ label: "Surface covered", value: TEXT.percent(worlds.water[row]!) },
			...(dry || liquidInVacuum ? [] : [{ label: "State", value: state }]),
			...(dry ? [] : [{ label: `${name} freezes at`, value: UNITS.celsius(freezing) }]),
			...(dry || worlds.air[row]! <= ATMOSPHERE.TRACE
				? []
				: [{ label: `${name} boils at`, value: UNITS.celsius(CLIMATE.boiling({ chemistry, pressure: worlds.pressure[row]! })) }]),
			...(chemistry > MAKEUP.METHANE ? [{ label: "Rich in", value: TEXT.capitalize(MAKEUP.CHEMISTRIES[chemistry]!) }] : []),
			{ label: "Temperature", value: UNITS.celsius(worlds.kelvin[row]!) },
		],
	}
}

function of(ref: EntityRef): ConditionStats {
	const at = ENTITIES.rowOf(ref)
	const sun = ENTITIES.sunOf(ref)
	const warmth = ORBIT.kelvin(sun)
	return {
		temperature: _temperature({ ...at, warmth, eccentricity: sun.eccentricity }),
		air: _air({ ...at, warmth, age: sun.age }),
		water: _water(at),
	}
}

export const CONDITION_STATS = { of }
