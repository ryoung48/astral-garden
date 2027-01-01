import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import { GASES } from "@/model/gases"
import { ORBIT } from "@/model/orbit"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { AirParams, ConditionRow, DayParams, LifeParams, SpinParams, TemperatureParams } from "@/model/system/stats/conditions/types"
import { TIDES } from "@/model/tides"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const RETROGRADE_DEGREES = 90
const ENDLESS = 1e-9
const MAIN_GASES = 2
const LEAST_MAIN_SHARE = 0.005
const LEAST_SHARE = 0.001
const SPECIAL_SURFACES = { [MAKEUP.DEEP]: "Deep ocean", [MAKEUP.MOLTEN]: "Molten", [MAKEUP.CORE]: "No surface" }

function _temperature({ worlds, row, kelvin }: TemperatureParams): Stat {
	return {
		label: "Temperature",
		value: UNITS.kelvin(worlds.kelvin[row]!),
		inputs: [
			{ label: "Hottest", value: UNITS.kelvin(worlds.hottest[row]!) },
			{ label: "Coldest", value: UNITS.kelvin(worlds.coldest[row]!) },
			{ label: "Bare-rock warmth", value: UNITS.kelvin(kelvin) },
			{ label: "Light reflected", value: TEXT.percent(worlds.albedo[row]!) },
			{ label: "Greenhouse", value: `× ${TEXT.figure(1 + worlds.greenhouse[row]!)}` },
			{ label: "Heat from inside", value: UNITS.kelvin(worlds.heat[row]!) },
		],
	}
}

function _air({ worlds, row, warmth, age }: AirParams): Stat[] {
	const pressure = worlds.pressure[row]!
	const thickness = { label: "Thickness", value: TEXT.capitalize(ATMOSPHERE.THICKNESSES[worlds.thickness[row]!]!) }
	const hazards = ATMOSPHERE.hazardNames(worlds.hazards[row]!)
	const kind = TEXT.capitalize(ATMOSPHERE.AIRS[worlds.air[row]!]!)
	const bulk = { diameter: worlds.diameter[row]!, mass: worlds.mass[row]! }
	const shares = GASES.mix({
		...bulk,
		warmth,
		age,
		pressure,
		type: worlds.type[row]!,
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
	const gases = GASES.ranked(shares).filter((gas) => shares[gas]! >= LEAST_SHARE)
	return [
		{
			label: "Air",
			value:
				gases
					.slice(0, MAIN_GASES)
					.filter((gas) => shares[gas]! >= LEAST_MAIN_SHARE)
					.map((gas) => `${GASES.FORMULAS[gas]} ${TEXT.percent(shares[gas]!)}`)
					.join(", ") || "None",
			inputs: [
				...gases.map((gas) => ({ label: TEXT.capitalize(GASES.NAMES[gas]!), value: `${TEXT.figure(shares[gas]! * 100)}%` })),
				{ label: "Type", value: kind },
				{ label: "Escape speed", value: UNITS.kilometersPerSecond(GASES.escapeSpeed(bulk)) },
				{ label: "Bare-rock warmth", value: UNITS.kelvin(warmth) },
				{ label: "Temperature", value: UNITS.kelvin(worlds.kelvin[row]!) },
				{ label: "Pressure", value: UNITS.bar(pressure) },
				{ label: "Greenhouse", value: `× ${TEXT.figure(1 + worlds.greenhouse[row]!)}` },
				{ label: "Sea cover", value: TEXT.percent(worlds.water[row]!) },
				{ label: "Life", value: TEXT.capitalize(BIOSPHERE.STAGES[worlds.life[row]!]!) },
				{ label: "System age", value: UNITS.billionYears(age) },
			],
		},
		{
			label: "Air type",
			value: kind,
			inputs: [
				thickness,
				...(worlds.oddity[row] ? [{ label: "Oddity", value: TEXT.capitalize(ATMOSPHERE.ODDITIES[worlds.oddity[row]!]!) }] : []),
				{ label: "Hazards", value: hazards.length > 0 ? TEXT.capitalize(hazards.join(", ")) : "None" },
			],
		},
		{
			label: "Pressure",
			value: UNITS.bar(pressure),
			inputs: [{ label: "Air type", value: kind }, thickness, { label: "Earth", value: UNITS.bar(1) }],
		},
	]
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
			...(dry ? [] : [{ label: `${name} freezes at`, value: UNITS.kelvin(freezing) }]),
			...(dry || worlds.air[row]! <= ATMOSPHERE.TRACE
				? []
				: [{ label: `${name} boils at`, value: UNITS.kelvin(CLIMATE.boiling({ chemistry, pressure: worlds.pressure[row]! })) }]),
			...(chemistry > MAKEUP.METHANE ? [{ label: "Rich in", value: TEXT.capitalize(MAKEUP.CHEMISTRIES[chemistry]!) }] : []),
			{ label: "Temperature", value: UNITS.kelvin(worlds.kelvin[row]!) },
		],
	}
}

function _life({ worlds, row, age }: LifeParams): Stat {
	const ecology = worlds.ecology[row]!
	const modifiers = BIOSPHERE.modifiers({
		age,
		air: worlds.air[row]!,
		thickness: worlds.thickness[row]!,
		hazards: worlds.hazards[row]!,
		liquid: worlds.liquid[row]!,
		kelvin: worlds.kelvin[row]!,
		hottest: worlds.hottest[row]!,
		coldest: worlds.coldest[row]!,
	})
	const factors = BIOSPHERE.FACTORS.map((label, factor) => ({ label, value: TEXT.signed(modifiers[factor]!) })).filter((_, factor) => modifiers[factor] !== 0)
	return {
		label: "Life",
		value: TEXT.capitalize(BIOSPHERE.STAGES[worlds.life[row]!]!),
		inputs: [
			{ label: "Kind", value: TEXT.capitalize(BIOSPHERE.ECOLOGIES[ecology]!) },
			...(ecology === BIOSPHERE.ENGINEERED ? [] : [{ label: "Chance roll", value: "0 to 10" }, ...factors]),
		],
	}
}

function _sunrise({ day, tilt, year }: DayParams): number {
	const turns = Math.abs(1 / day + (tilt > RETROGRADE_DEGREES ? 1 : -1) / year)
	return turns < ENDLESS ? Number.POSITIVE_INFINITY : 1 / turns
}

function _spin({ worlds, row, years, moon, distance, diameter, eccentricity, age }: SpinParams): Stat[] {
	const tilt = worlds.tilt[row]!
	const day = worlds.day[row]!
	const lock = worlds.lock[row]!
	const year = years * UNITS.DAYS_PER_YEAR * UNITS.HOURS_PER_DAY
	const sunrise = lock === TIDES.STAR ? Number.POSITIVE_INFINITY : _sunrise({ day, tilt, year })
	const turn = { label: "One full turn", value: UNITS.hours(day) }
	const direction = { label: "Direction", value: tilt > RETROGRADE_DEGREES ? "Retrograde" : "Prograde" }
	return [
		{
			label: "Day",
			value: sunrise === Number.POSITIVE_INFINITY ? "Never ends" : UNITS.hours(sunrise),
			inputs: [turn, { label: "Year", value: UNITS.years(years) }, direction],
		},
		{
			label: "Tidal lock",
			value: lock === TIDES.FREE ? "None" : lock === TIDES.RESONANT ? "3:2" : `To ${TIDES.LOCKS[lock]}`,
			inputs: [
				turn,
				{ label: "Size", value: UNITS.km(diameter) },
				{ label: moon ? "Distance from planet" : "Distance from star", value: moon ? UNITS.km(distance) : UNITS.au(distance) },
				{ label: "Eccentricity", value: TEXT.figure(eccentricity) },
				{ label: "Axial tilt", value: UNITS.degrees(tilt) },
				{ label: "Air pressure", value: UNITS.bar(worlds.pressure[row]!) },
				{ label: "System age", value: UNITS.billionYears(age) },
			],
		},
		{
			label: "Axial tilt",
			value: UNITS.degrees(tilt),
			inputs: [direction, { label: "Earth", value: UNITS.degrees(23.4) }],
		},
	]
}

function of(ref: EntityRef): Stat[] {
	const { bodies, moons } = ref.system
	const moon = ENTITIES.isMoon(ref)
	const at = moon ? { worlds: moons, row: ENTITIES.moonOf(ref) } : { worlds: bodies, row: ENTITIES.bodyOf(ref) }
	const planet = moon ? moons.body[at.row]! : at.row
	const sun = ENTITIES.sunOf(ref)
	const { age } = sun
	const warmth = ORBIT.kelvin(sun)
	return [
		_temperature({ ...at, kelvin: warmth }),
		..._air({ ...at, age, warmth }),
		_water(at),
		_life({ ...at, age }),
		..._spin({
			...at,
			moon,
			years: bodies.years[planet]!,
			distance: moon ? moons.distance[at.row]! : bodies.axis[planet]!,
			diameter: (moon ? moons : bodies).diameter[at.row]!,
			eccentricity: (moon ? moons : bodies).eccentricity[at.row]!,
			age,
		}),
	]
}

export const CONDITION_STATS = { of }
