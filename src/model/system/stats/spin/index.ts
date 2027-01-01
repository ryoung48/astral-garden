import { ENTITIES } from "@/model/system/entities"
import type { DesignationParams } from "@/model/system/entities/types"
import type { DayParams } from "@/model/system/stats/spin/types"
import { SURVEY } from "@/model/system/survey"
import { TIDES } from "@/model/tides"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const RETROGRADE_DEGREES = 90
const ENDLESS = 1e-9

function _sunrise({ day, tilt, year }: DayParams): number {
	const turns = Math.abs(1 / day + (tilt > RETROGRADE_DEGREES ? 1 : -1) / year)
	return turns < ENDLESS ? Number.POSITIVE_INFINITY : 1 / turns
}

function _lock(ref: DesignationParams): string {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const lock = worlds.lock[row]!
	if (lock === TIDES.FREE) return "None"
	const star = ENTITIES.centerLabel(ENTITIES.isMoon(ref) ? { ...ref, entity: ENTITIES.hostOf(ref) } : ref)
	if (lock === TIDES.STAR) return star
	if (lock === TIDES.PLANET) return ENTITIES.label({ ...ref, entity: ENTITIES.hostOf(ref) })
	if (lock === TIDES.MOON) return ENTITIES.label({ ...ref, entity: SURVEY.faced(ref) })
	return "3:2 resonance"
}

function of(ref: DesignationParams): Stat {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const { bodies, moons } = ref.system
	const years = bodies.years[ENTITIES.isMoon(ref) ? moons.body[row]! : row]!
	const tilt = worlds.tilt[row]!
	const day = worlds.day[row]!
	const year = years * UNITS.DAYS_PER_YEAR * UNITS.HOURS_PER_DAY
	const sunrise = worlds.lock[row] === TIDES.STAR ? Number.POSITIVE_INFINITY : _sunrise({ day, tilt, year })
	const direction = tilt > RETROGRADE_DEGREES ? "retrograde" : "prograde"
	return {
		label: "Day",
		value: sunrise === Number.POSITIVE_INFINITY ? "Never ends" : UNITS.hours(sunrise),
		inputs: [
			{ label: "One full turn", value: UNITS.hours(day) },
			{ label: ENTITIES.isMoon(ref) ? "Planet's year" : "Year", value: UNITS.years(years) },
			{ label: "Axial tilt", value: `${UNITS.degrees(tilt)}, ${direction}` },
			{ label: "Tidal lock", value: _lock(ref) },
			{ label: "Chance of locking", value: TEXT.percent(TIDES.chance(worlds.pull[row]!)) },
		],
	}
}

export const SPIN_STATS = { of }
