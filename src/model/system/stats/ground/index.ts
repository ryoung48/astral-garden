import { MAKEUP } from "@/model/climate/makeup"
import { CONTINENTS } from "@/model/continents"
import { PLANET } from "@/model/planet"
import { SEISMOLOGY } from "@/model/seismology"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { PiecesParams, ShapeParams } from "@/model/system/stats/ground/types"
import { SURVEY } from "@/model/system/survey"
import type { Stat, StatInput } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const LAND_NAMES = {
	major: { one: "continent", many: "continents" },
	minor: { one: "large island", many: "large islands" },
	small: "small islands",
}
const SEA_NAMES = { major: { one: "major sea", many: "major seas" }, minor: { one: "minor sea", many: "minor seas" }, small: "lakes" }
const HALF = 0.5
const LEAST_SEA = 0.01

function _pieces({ pieces: { major, majorCount, minor, minorCount, small }, names }: PiecesParams): StatInput[] {
	return [
		{ label: `In ${TEXT.count({ count: majorCount, ...names.major })}`, share: major },
		{ label: `In ${TEXT.count({ count: minorCount, ...names.minor })}`, share: minor },
		{ label: `In ${names.small}`, share: small },
	].flatMap(({ label, share }) => (share > 0 ? [{ label, value: TEXT.percent(share) }] : []))
}

function _shape({ land, sea, water }: ShapeParams): string {
	if (water < LEAST_SEA) return "Unbroken land"
	if (1 - water < LEAST_SEA) return "No land"
	if (water < HALF) return sea.majorCount > 0 ? TEXT.count({ count: sea.majorCount, ...SEA_NAMES.major }) : "Small seas"
	return land.majorCount > 0 ? TEXT.count({ count: land.majorCount, ...LAND_NAMES.major }) : "Islands only"
}

function _continentality(ref: EntityRef): Stat {
	const { water } = ENTITIES.worldOf(ref)
	const { gathering, land, sea } = SURVEY.continents(ref)
	return {
		label: "Continentality",
		value: _shape({ land, sea, water }),
		note: "How far land and sea are gathered into a few big pieces instead of many small ones.",
		inputs: [
			{ label: TEXT.capitalize(CONTINENTS.GATHERINGS[gathering]!), value: `${gathering} of ${CONTINENTS.MOST_GATHERED}` },
			{ label: "Land", value: TEXT.percent(1 - water) },
			..._pieces({ pieces: land, names: LAND_NAMES }),
			{ label: "Sea", value: TEXT.percent(water) },
			..._pieces({ pieces: sea, names: SEA_NAMES }),
		],
	}
}

function _seismology(ref: EntityRef): Stat {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const { residual, tidal, stress, regime, crust } = SURVEY.quakes(ref)
	const activity = TEXT.capitalize(SEISMOLOGY.REGIMES[regime]!)
	const found = SEISMOLOGY.CRUSTS[crust]
	return {
		label: "Seismology",
		value: found ? TEXT.capitalize(found.name) : activity,
		note: found?.note ?? "How much the ground is shaken and reshaped by heat from inside.",
		inputs: [
			{ label: "Activity", value: activity },
			{ label: "Heat left from forming", value: TEXT.figure(residual) },
			{ label: "Heat from tides", value: TEXT.signed(tidal) },
			{ label: "Total heat", value: TEXT.figure(stress) },
			{ label: "Active above", value: String(SEISMOLOGY.ACTIVE_ABOVE) },
			{ label: "Type", value: TEXT.capitalize(PLANET.TYPES[worlds.type[row]!]!) },
			{ label: "Temperature", value: UNITS.celsius(worlds.kelvin[row]!) },
			{ label: "Sea cover", value: TEXT.percent(worlds.water[row]!) },
			{ label: "Gravity", value: `${TEXT.figure(PLANET.gravity(ENTITIES.worldOf(ref)))} g` },
			{ label: "System age", value: UNITS.billionYears(ENTITIES.sunOf(ref).age) },
		],
	}
}

function of(ref: EntityRef): Stat[] {
	const { worlds, row } = ENTITIES.rowOf(ref)
	if (worlds.kind[row] === PLANET.JOVIAN) return []
	return worlds.liquid[row] === MAKEUP.MOLTEN ? [_seismology(ref)] : [_continentality(ref), _seismology(ref)]
}

export const GROUND_STATS = { of }
