import { ENTITIES } from "@/model/system/entities"
import type { DesignationParams } from "@/model/system/entities/types"
import type { DayParams } from "@/model/system/stats/spin/types"
import type { SpinStats } from "@/model/system/stats/types"
import { SURVEY } from "@/model/system/survey"
import { TIDES } from "@/model/tides"
import type { Tint } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const RETROGRADE_DEGREES = 90
const ENDLESS = 1e-9
const TURNS_PER_ORBIT = 1.5

function _sunrise({ day, tilt, year }: DayParams): number {
	const turns = Math.abs(1 / day + (tilt > RETROGRADE_DEGREES ? 1 : -1) / year)
	return turns < ENDLESS ? Number.POSITIVE_INFINITY : 1 / turns
}

// A resonance keeps only the spin, so its partner is whatever orbit the spin is in step with.
function _resonant(ref: DesignationParams): string {
	if (ENTITIES.isMoon(ref)) return ENTITIES.label({ ...ref, entity: ENTITIES.hostOf(ref) })
	const { bodies, moons } = ref.system
	const body = ENTITIES.bodyOf(ref)
	const period = bodies.day[body]! * TURNS_PER_ORBIT
	const miss = (days: number) => Math.abs(days * UNITS.HOURS_PER_DAY - period)
	let nearest = miss(bodies.years[body]! * UNITS.DAYS_PER_YEAR)
	let partner = ENTITIES.centerLabel(ref)
	for (const entity of ENTITIES.childrenOf(ref)) {
		if (!ENTITIES.isMoon({ ...ref, entity })) continue
		const off = miss(moons.days[ENTITIES.moonOf({ ...ref, entity })]!)
		if (off >= nearest) continue
		nearest = off
		partner = ENTITIES.label({ ...ref, entity })
	}
	return partner
}

function _lock(ref: DesignationParams): string {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const lock = worlds.lock[row]!
	if (lock === TIDES.FREE) return "None"
	const star = ENTITIES.centerLabel(ENTITIES.isMoon(ref) ? { ...ref, entity: ENTITIES.hostOf(ref) } : ref)
	if (lock === TIDES.STAR) return star
	if (lock === TIDES.PLANET) return ENTITIES.label({ ...ref, entity: ENTITIES.hostOf(ref) })
	if (lock === TIDES.MOON) return ENTITIES.label({ ...ref, entity: SURVEY.faced(ref) })
	return `3:2 with ${_resonant(ref)}`
}

function of(ref: DesignationParams): SpinStats {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const { bodies, moons } = ref.system
	const years = bodies.years[ENTITIES.isMoon(ref) ? moons.body[row]! : row]!
	const tilt = worlds.tilt[row]!
	const day = worlds.day[row]!
	const year = years * UNITS.DAYS_PER_YEAR * UNITS.HOURS_PER_DAY
	const sunrise = worlds.lock[row] === TIDES.STAR ? Number.POSITIVE_INFINITY : _sunrise({ day, tilt, year })
	const adrift = ENTITIES.isAdrift(ref.system)
	const direction = tilt > RETROGRADE_DEGREES ? "retrograde" : "prograde"
	const locked = worlds.lock[row] !== TIDES.FREE
	const lock: Tint = { scale: "lock", at: worlds.lock[row]! }
	const turn: Tint = { scale: "rotation", at: day }
	return {
		day: [
			...(adrift ? [] : [{ label: "Day", value: sunrise === Number.POSITIVE_INFINITY ? "Never ends" : UNITS.hours(sunrise), tint: locked ? lock : turn }]),
			{ label: "One full turn", value: UNITS.hours(day), tint: turn },
			...(ENTITIES.isMoon(ref) && !adrift
				? [{ label: "Planet's year", value: UNITS.years(years), tint: { scale: "period" as const, at: years * UNITS.DAYS_PER_YEAR } }]
				: []),
		],
		tilt: [{ label: "Axial tilt", value: `${UNITS.degrees(tilt)}, ${direction}`, tint: { scale: "tilt", at: tilt } }],
		lock: [
			{ label: "Tidal lock", value: _lock(ref), ...(locked ? { tint: lock } : {}) },
			{ label: "Chance of locking", value: TEXT.percent(TIDES.chance(worlds.pull[row]!)) },
		],
	}
}

const NONE: SpinStats = { day: [], tilt: [], lock: [] }

export const SPIN_STATS = { NONE, of }
