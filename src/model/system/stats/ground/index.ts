import { MAKEUP } from "@/model/climate/makeup"
import { CONTINENTS } from "@/model/continents"
import { PLANET } from "@/model/planet"
import { SEISMOLOGY } from "@/model/seismology"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { PiecesParams, QuakesParams, RaiserParams, ShapeParams, TidesParams } from "@/model/system/stats/ground/types"
import { SURVEY } from "@/model/system/survey"
import { STAT } from "@/shared/stat"
import type { Stat, StatInput } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const LAND_NAMES = {
	major: { one: "continent", many: "continents" },
	minor: { one: "large island", many: "large islands" },
	small: "small islands",
}
const SEA_NAMES = { major: { one: "major sea", many: "major seas" }, minor: { one: "minor sea", many: "minor seas" }, small: "lakes" }
const MOST_TIDES = 4
const LEAST_POINTS = 0.01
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

function _settled(points: number): number {
	return points < LEAST_POINTS ? 0 : points
}

function _raiser({ ref, entity }: RaiserParams): string {
	const { system } = ref
	if (!ENTITIES.isStar({ system, entity })) return ENTITIES.name({ system, entity })
	return ENTITIES.centerName(ENTITIES.isMoon(ref) ? { system, entity: ENTITIES.hostOf(ref) } : ref)
}

function _tides({ ref, tides, surge }: TidesParams): StatInput[] {
	const shown = tides.slice(0, MOST_TIDES).filter(({ meters }) => meters >= LEAST_POINTS)
	const rest = surge - shown.reduce((sum, { meters }) => sum + meters, 0)
	return [
		...shown.map(({ entity, meters }) => ({ label: `Surface tide from ${_raiser({ ref, entity })}`, value: TEXT.signed(meters) })),
		...(rest >= LEAST_POINTS ? [{ label: "Other surface tides", value: TEXT.signed(rest) }] : []),
	]
}

function _activity({ ref, quakes: { residual, flexing, tides, surge, stress, regime } }: QuakesParams): Stat {
	return {
		label: "Seismic activity",
		value: `${TEXT.figure(_settled(stress))}, ${SEISMOLOGY.REGIMES[regime]}`,
		note: `How strongly the ground is heated and strained. It is ${Array.from(SEISMOLOGY.REGIME_ABOVE, (above, step) => `${SEISMOLOGY.REGIMES[step + 1]} above ${above}`).join(", ")}.`,
		inputs: [
			{ label: "Heat left from forming", value: TEXT.figure(residual) },
			...(ENTITIES.isMoon(ref) ? [{ label: "Tidal flexing by its planet", value: TEXT.signed(_settled(flexing)) }] : []),
			..._tides({ ref, tides, surge }),
			{ label: "Total", value: TEXT.figure(_settled(stress)) },
		],
	}
}

function _crust({ ref, quakes: { stress, regime, crust } }: QuakesParams): Stat[] {
	const { worlds, row } = ENTITIES.rowOf(ref)
	if (crust === SEISMOLOGY.NONE) return []
	const { name, note } = SEISMOLOGY.CRUSTS[crust]!
	return [
		{
			label: "Crust",
			value: TEXT.capitalize(name),
			note,
			inputs: [
				{ label: "Seismic activity", value: `${TEXT.figure(_settled(stress))}, ${SEISMOLOGY.REGIMES[regime]}` },
				{ label: "Type", value: TEXT.capitalize(PLANET.TYPES[worlds.type[row]!]!) },
				{ label: "Temperature", value: UNITS.celsius(worlds.kelvin[row]!) },
				{ label: "Sea cover", value: TEXT.percent(worlds.water[row]!) },
				{ label: "Gravity", value: `${TEXT.figure(PLANET.gravity(ENTITIES.worldOf(ref)))} g` },
				{ label: "System age", value: UNITS.billionYears(ENTITIES.sunOf(ref).age) },
			],
		},
	]
}

function surface(ref: EntityRef): Stat[] {
	const { worlds, row } = ENTITIES.rowOf(ref)
	return worlds.kind[row] === PLANET.JOVIAN || worlds.liquid[row] === MAKEUP.MOLTEN ? [] : [_continentality(ref)]
}

function interior(ref: EntityRef): Stat[] {
	if (ENTITIES.worldOf(ref).kind === PLANET.JOVIAN) return []
	const quaking = { ref, quakes: SURVEY.quakes(ref) }
	return [STAT.fold({ stat: _activity(quaking), related: _crust(quaking) })]
}

export const GROUND_STATS = { surface, interior }
