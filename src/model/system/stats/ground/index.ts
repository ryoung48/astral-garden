import { MAKEUP } from "@/model/climate/makeup"
import { PLANET } from "@/model/planet"
import { SEISMOLOGY } from "@/model/seismology"
import { ENTITIES } from "@/model/system/entities"
import type { DesignationParams, EntityRef } from "@/model/system/entities/types"
import type { RaiserParams, ShapeParams, TidesParams } from "@/model/system/stats/ground/types"
import { SURVEY } from "@/model/system/survey"
import type { Stat, StatInput, Tint } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"

const LAND_NAMES = { one: "continent", many: "continents" }
const SEA_NAMES = { one: "major sea", many: "major seas" }
const MOST_TIDES = 4
const LEAST_POINTS = 0.01
const SOURCES = { inner: 0, flexing: 1, surge: 2, impact: 3 }
const HALF = 0.5
const LEAST_SEA = 0.01

function _shape({ land, sea, water }: ShapeParams): string {
	if (water < LEAST_SEA) return "Unbroken land"
	if (1 - water < LEAST_SEA) return "No land"
	if (water < HALF) return sea.majorCount > 0 ? TEXT.count({ count: sea.majorCount, ...SEA_NAMES }) : "Small seas"
	return land.majorCount > 0 ? TEXT.count({ count: land.majorCount, ...LAND_NAMES }) : "Islands only"
}

function coverage(ref: EntityRef): StatInput[] {
	const { worlds, row } = ENTITIES.rowOf(ref)
	if (worlds.kind[row] === PLANET.JOVIAN || worlds.liquid[row] === MAKEUP.MOLTEN) return []
	const { land, sea } = SURVEY.continents(ref)
	return [{ label: "Land and sea", value: _shape({ land, sea, water: worlds.water[row]! }) }]
}

function _settled(points: number): number {
	return points < LEAST_POINTS ? 0 : points
}

function _raiser({ ref, entity }: RaiserParams): string {
	if (!ENTITIES.isStar({ ...ref, entity })) return ENTITIES.label({ ...ref, entity })
	return ENTITIES.centerLabel(ENTITIES.isMoon(ref) ? { ...ref, entity: ENTITIES.hostOf(ref) } : ref)
}

function _tides({ ref, tides, surge }: TidesParams): StatInput[] {
	const shown = tides.slice(0, MOST_TIDES).filter(({ meters }) => meters >= LEAST_POINTS)
	const tint: Tint = { scale: "source", at: SOURCES.surge }
	const rest = surge - shown.reduce((sum, { meters }) => sum + meters, 0)
	return [
		...shown.map(({ entity, meters }) => ({ label: `Surface tide from ${_raiser({ ref, entity })}`, value: TEXT.signed(meters), tint })),
		...(rest >= LEAST_POINTS ? [{ label: "Other surface tides", value: TEXT.signed(rest), tint }] : []),
	]
}

function _crust(crust: number): StatInput[] {
	if (crust === SEISMOLOGY.NONE) return []
	const { name, note } = SEISMOLOGY.CRUSTS[crust]!
	return [{ label: "Crust", value: TEXT.capitalize(name), note }]
}

function of(ref: DesignationParams): Stat[] {
	if (ENTITIES.worldOf(ref).kind === PLANET.JOVIAN) return []
	const { residual, flexing, tides, surge, impact, stress, regime, crust } = SURVEY.quakes(ref)
	const tint: Tint = { scale: "quakes", at: regime }
	return [
		{
			label: "Seismology",
			value: `${TEXT.figure(_settled(stress))}, ${SEISMOLOGY.REGIMES[regime]}`,
			tint,
			inputs: [
				{ label: "Heat left from forming", value: TEXT.figure(residual), tint: { scale: "source", at: SOURCES.inner } },
				...(ENTITIES.isMoon(ref)
					? [
							{
								label: `Tidal flexing by ${ENTITIES.label({ ...ref, entity: ENTITIES.hostOf(ref) })}`,
								value: TEXT.signed(_settled(flexing)),
								tint: { scale: "source" as const, at: SOURCES.flexing },
							},
						]
					: []),
				..._tides({ ref, tides, surge }),
				...(impact > 0 ? [{ label: "Collision with another planet", value: TEXT.signed(impact), tint: { scale: "source" as const, at: SOURCES.impact } }] : []),
				{ label: "Total", value: TEXT.figure(_settled(stress)), tint },
				..._crust(crust),
			],
		},
	]
}

export const GROUND_STATS = { coverage, of }
