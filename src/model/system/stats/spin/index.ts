import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { DayParams } from "@/model/system/stats/spin/types"
import { TIDES } from "@/model/tides"
import { STAT } from "@/shared/stat"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const RETROGRADE_DEGREES = 90
const ENDLESS = 1e-9

function _sunrise({ day, tilt, year }: DayParams): number {
	const turns = Math.abs(1 / day + (tilt > RETROGRADE_DEGREES ? 1 : -1) / year)
	return turns < ENDLESS ? Number.POSITIVE_INFINITY : 1 / turns
}

function _lock(ref: EntityRef): Stat {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const { moons } = ref.system
	const { age, axis, mass } = ENTITIES.sunOf(ref)
	const lock = worlds.lock[row]!
	const pull = worlds.pull[row]!
	const planet = ENTITIES.worldOf({ system: ref.system, entity: ENTITIES.hostOf(ref) })
	const around = ENTITIES.isMoon(ref)
		? [
				{ label: "Planet's mass", value: UNITS.earths(planet.mass) },
				{ label: "Distance from planet", value: UNITS.km(moons.distance[row]!) },
			]
		: [
				{ label: "Star's mass", value: UNITS.suns(mass) },
				{ label: "Distance from star", value: UNITS.au(axis) },
				{ label: "Moons", value: String(moons.body.subarray(0, moons.count).filter((body) => body === row).length) },
			]
	return {
		label: "Tidal lock",
		value: lock === TIDES.FREE ? "None" : lock === TIDES.RESONANT ? "3:2" : `To ${TIDES.LOCKS[lock]}`,
		note: `${TIDES.NOTES[lock]} Gravity slows a world's spin, most of all close to something heavy.`,
		inputs: [
			{ label: "Pull toward locking", value: TEXT.signed(pull) },
			{ label: "Chance of locking", value: TEXT.percent(TIDES.chance(pull)) },
			{ label: "One full turn", value: UNITS.hours(worlds.day[row]!) },
			...around,
			{ label: "Diameter", value: UNITS.km(worlds.diameter[row]!) },
			{ label: "Eccentricity", value: TEXT.figure(worlds.eccentricity[row]!) },
			{ label: "Axial tilt", value: UNITS.degrees(worlds.tilt[row]!) },
			{ label: "Air pressure", value: UNITS.bar(worlds.pressure[row]!) },
			{ label: "System age", value: UNITS.billionYears(age) },
		],
	}
}

function of(ref: EntityRef): Stat {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const { bodies, moons } = ref.system
	const years = bodies.years[ENTITIES.isMoon(ref) ? moons.body[row]! : row]!
	const tilt = worlds.tilt[row]!
	const day = worlds.day[row]!
	const year = years * UNITS.DAYS_PER_YEAR * UNITS.HOURS_PER_DAY
	const sunrise = worlds.lock[row] === TIDES.STAR ? Number.POSITIVE_INFINITY : _sunrise({ day, tilt, year })
	const direction = { label: "Direction", value: tilt > RETROGRADE_DEGREES ? "Retrograde" : "Prograde" }
	return STAT.fold({
		stat: {
			label: "Day",
			value: sunrise === Number.POSITIVE_INFINITY ? "Never ends" : UNITS.hours(sunrise),
			inputs: [{ label: "One full turn", value: UNITS.hours(day) }, { label: "Year", value: UNITS.years(years) }, direction],
		},
		related: [
			{
				label: "Axial tilt",
				value: UNITS.degrees(tilt),
				inputs: [direction, { label: "Earth", value: UNITS.degrees(23.4) }],
			},
			_lock(ref),
		],
	})
}

export const SPIN_STATS = { of }
