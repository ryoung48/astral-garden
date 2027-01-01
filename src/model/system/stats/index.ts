import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { STAR } from "@/model/star"
import { SPECTRUM } from "@/model/star/spectrum"
import { BELTS } from "@/model/system/belts"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import { HIERARCHY } from "@/model/system/hierarchy"
import { CONDITION_STATS } from "@/model/system/stats/conditions"
import { GROUND_STATS } from "@/model/system/stats/ground"
import { LIFE_STATS } from "@/model/system/stats/life"
import { SPIN_STATS } from "@/model/system/stats/spin"
import type { PathParams } from "@/model/system/stats/types"
import type { System } from "@/model/system/types"
import { STAT } from "@/shared/stat"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const SUN_KM = 1.3914e6
const RETROGRADE_DEGREES = 90
const CLASS_NAMES = ["bright supergiant", "supergiant", "bright giant", "giant", "subgiant", "main sequence", "subdwarf", "neutron star", "pulsar", "magnetar"]

function spectralType({ system: { stars }, entity: star }: EntityRef): string {
	const spectral = stars.spectral[star]!
	const luminosityClass = stars.luminosityClass[star]!
	if (spectral === SPECTRUM.BLACK_HOLE) return "Black hole"
	if (spectral === SPECTRUM.NEUTRON_STAR) return TEXT.capitalize(CLASS_NAMES[luminosityClass]!)
	if (spectral === SPECTRUM.WHITE_DWARF) return "White dwarf"
	const code = `${SPECTRUM.IDS[spectral]}${stars.subtype[star]}`
	if (SPECTRUM.isBrownDwarf(spectral)) return `${code} brown dwarf`
	return `${code} ${SPECTRUM.LUMINOSITY_IDS[luminosityClass]} ${STAR.isProtostar({ stars, star }) ? "protostar" : CLASS_NAMES[luminosityClass]}`
}

function kind(ref: EntityRef): string {
	if (ENTITIES.isStar(ref)) return spectralType(ref)
	if (ENTITIES.isBelt(ref) && BELTS.isIcy({ belts: ref.system.belts, belt: ENTITIES.beltOf(ref) })) return "Ice asteroid belt"
	const { type, frozen } = ENTITIES.worldOf(ref)
	return TEXT.capitalize(frozen ? `frozen ${PLANET.TYPES[type]}` : PLANET.TYPES[type]!)
}

function _path({ around, axis, eccentricity, inclination, years, mass, length, setting }: PathParams): Stat[] {
	const retrograde = inclination > RETROGRADE_DEGREES
	return [
		STAT.fold({
			stat: {
				label: "Orbit",
				value: length(axis),
				inputs: [
					{ label: "Around", value: around },
					{ label: "Nearest", value: length(axis * (1 - eccentricity)) },
					{ label: "Farthest", value: length(axis * (1 + eccentricity)) },
				],
			},
			related: [
				...setting,
				_eccentricity({ eccentricity, axis, length }),
				{
					label: "Inclination",
					value: UNITS.degrees(inclination),
					inputs: [
						{ label: "Direction", value: retrograde ? "Retrograde" : "Prograde" },
						{ label: "Retrograde above", value: UNITS.degrees(RETROGRADE_DEGREES) },
					],
				},
			],
		}),
		{
			label: "Year",
			value: UNITS.years(years),
			inputs: [
				{ label: "Orbit", value: length(axis) },
				{ label: "Mass it orbits with", value: mass },
			],
		},
	]
}

function _star(ref: EntityRef): Stat[] {
	const { stars } = ref.system
	const star = ref.entity
	const spectral = stars.spectral[star]!
	const hole = spectral === SPECTRUM.BLACK_HOLE
	const mass = stars.mass[star]!
	const temperature = stars.temperature[star]!
	const typed = [
		{ label: "Spectral type", value: SPECTRUM.IDS[spectral]! },
		{ label: "Luminosity class", value: SPECTRUM.LUMINOSITY_IDS[stars.luminosityClass[star]!]! },
		{ label: "Subtype", value: String(stars.subtype[star]) },
	]
	const stats: Stat[] = [
		STAT.fold({
			stat: { label: "Mass", value: UNITS.suns(mass), inputs: typed },
			related: [
				{
					label: hole ? "Disk diameter" : "Diameter",
					value: UNITS.km(stars.diameter[star]! * SUN_KM),
					inputs: [
						{ label: "The Sun", value: UNITS.km(SUN_KM) },
						{ label: "Compared with it", value: `× ${TEXT.figure(stars.diameter[star]!)}` },
					],
				},
			],
		}),
		{
			label: "Brightness",
			value: UNITS.suns(stars.luminosity[star]!),
			inputs: hole
				? [{ label: "Source", value: "Hot disk" }]
				: [
						{ label: "Diameter squared", value: `× ${TEXT.figure(stars.diameter[star]! ** 2)}` },
						{ label: "Temperature", value: UNITS.kelvin(temperature) },
					],
		},
		{
			label: "Age",
			value: UNITS.billionYears(stars.age[star]!),
			inputs: [{ label: "Mass", value: UNITS.suns(mass) }, ...typed],
		},
	]
	if (!hole) stats.splice(1, 0, { label: "Temperature", value: UNITS.kelvin(temperature), inputs: typed })
	const parent = stars.parent[star]!
	if (parent === STAR.NO_PARENT) return stats
	const close = stars.role[star] === STAR.EPISTELLAR
	const pairs = close ? mass + stars.mass[parent]! : HIERARCHY.pairMass({ stars, star }) + HIERARCHY.pairMass({ stars, star: parent })
	return [
		...stats,
		..._path({
			around: ENTITIES.name({ system: ref.system, entity: parent }),
			axis: stars.axis[star]!,
			eccentricity: stars.eccentricity[star]!,
			inclination: stars.inclination[star]!,
			years: stars.years[star]!,
			mass: UNITS.suns(pairs),
			length: UNITS.au,
			setting: [],
		}),
	]
}

function _eccentricity({ eccentricity, axis, length }: Pick<PathParams, "eccentricity" | "axis" | "length">): Stat {
	return {
		label: "Eccentricity",
		value: TEXT.figure(eccentricity),
		inputs: [
			{ label: "Circle", value: "0" },
			{ label: "Average distance", value: length(axis) },
			{ label: "Closer and farther by", value: length(axis * eccentricity) },
		],
	}
}

function _zone({ luminosity, axis }: { luminosity: number; axis: number }): Stat {
	return {
		label: "Zone",
		value: TEXT.capitalize(ORBIT.ZONES[ORBIT.zone({ luminosity, axis })]!),
		inputs: [
			{ label: "Starlight", value: UNITS.suns(luminosity) },
			{ label: "Distance", value: UNITS.au(axis) },
			{ label: "Bare-rock warmth", value: UNITS.celsius(ORBIT.kelvin({ luminosity, axis })) },
			{ label: "Epistellar above", value: UNITS.celsius(ORBIT.EPISTELLAR_KELVIN) },
			{ label: "Outer below", value: UNITS.celsius(ORBIT.OUTER_KELVIN) },
		],
	}
}

function _belt(ref: EntityRef): Stat[] {
	const { belts } = ref.system
	const belt = ENTITIES.beltOf(ref)
	const shares = [
		{ label: "Metal", value: `${belts.metal[belt]}%` },
		{ label: "Stone", value: `${belts.stone[belt]}%` },
		{ label: "Carbon", value: `${belts.carbon[belt]}%` },
		{ label: "Ice", value: `${belts.ice[belt]}%` },
	]
	const sun = ENTITIES.sunOf(ref)
	const frost = [
		{ label: "Bare-rock warmth", value: UNITS.celsius(ORBIT.kelvin(sun)) },
		{ label: "Ice lasts below", value: UNITS.celsius(BELTS.SNOW_KELVIN) },
	]
	return [
		{
			label: "Richness",
			value: String(belts.richness[belt]),
			inputs: [...shares, { label: "Bulk", value: String(belts.bulk[belt]) }],
		},
		...shares.map((share, index) => ({
			...share,
			inputs: [...shares.filter((_, other) => other !== index), { label: "Dust and the rest", value: `${_rest(ref)}%` }, ...frost],
		})),
	]
}

function _width(ref: EntityRef): Stat {
	const { inner, outer } = ref.system.belts
	const belt = ENTITIES.beltOf(ref)
	return {
		label: "Width",
		value: UNITS.au(outer[belt]! - inner[belt]!),
		inputs: [
			{ label: "Inner edge", value: UNITS.au(inner[belt]!) },
			{ label: "Outer edge", value: UNITS.au(outer[belt]!) },
		],
	}
}

function _rest(ref: EntityRef): number {
	const { metal, stone, carbon, ice } = ref.system.belts
	const belt = ENTITIES.beltOf(ref)
	return 100 - metal[belt]! - stone[belt]! - carbon[belt]! - ice[belt]!
}

function _bulk(ref: EntityRef): Stat {
	const { kind: group, diameter, mass, material } = ENTITIES.worldOf(ref)
	const size = diameter / PLANET.EARTH_KM
	return STAT.fold({
		stat: {
			label: "Size",
			value: UNITS.km(diameter),
			inputs: [
				{ label: "Diameter", value: UNITS.km(diameter) },
				{ label: "Size group", value: TEXT.capitalize(PLANET.KINDS[group]!) },
				{ label: "Earth", value: UNITS.km(PLANET.EARTH_KM) },
				{ label: "Compared with it", value: `× ${TEXT.figure(size)}` },
			],
		},
		related: [
			{
				label: "Gravity",
				value: `${TEXT.figure(PLANET.gravity({ mass, diameter }))} g`,
				inputs: [
					{ label: "Mass", value: UNITS.earths(mass) },
					{ label: "Diameter squared", value: `÷ ${TEXT.figure(size ** 2)}` },
				],
			},
			{
				label: "Mass",
				value: UNITS.earths(mass),
				inputs: [
					{ label: "Volume", value: UNITS.earths(size ** 3) },
					{ label: "Density, Earth is 1", value: TEXT.figure(mass / size ** 3) },
				],
			},
			{
				label: "Composition",
				value: TEXT.capitalize(PLANET.MATERIALS[material]!),
				note: PLANET.MATERIAL_NOTES[material]!,
				inputs: [
					{ label: "Density, Earth is 1", value: TEXT.figure(mass / size ** 3) },
					{ label: "Mass", value: UNITS.earths(mass) },
					{ label: "Diameter", value: UNITS.km(diameter) },
					{ label: "Distance from star", value: UNITS.au(ENTITIES.sunOf(ref).axis) },
					{ label: "System age", value: UNITS.billionYears(ENTITIES.sunOf(ref).age) },
				],
			},
		],
	})
}

function _world(ref: EntityRef): Stat[] {
	const { temperature, air, water } = CONDITION_STATS.of(ref)
	return [
		SPIN_STATS.of(ref),
		_bulk(ref),
		air,
		temperature,
		STAT.fold({ stat: water, related: GROUND_STATS.surface(ref) }),
		...GROUND_STATS.interior(ref),
		...LIFE_STATS.of(ref),
	]
}

function _body(ref: EntityRef): Stat[] {
	const { bodies } = ref.system
	const body = ENTITIES.bodyOf(ref)
	const { mass, luminosity } = ENTITIES.sunOf(ref)
	const axis = bodies.axis[body]!
	const belt = ENTITIES.isBelt(ref)
	return [
		..._path({
			around: ENTITIES.centerName(ref),
			axis,
			eccentricity: bodies.eccentricity[body]!,
			inclination: bodies.inclination[body]!,
			years: bodies.years[body]!,
			mass: UNITS.suns(mass),
			length: UNITS.au,
			setting: [...(belt ? [_width(ref)] : []), _zone({ luminosity, axis })],
		}),
		...(belt ? _belt(ref) : _world(ref)),
	]
}

function _moon(ref: EntityRef): Stat[] {
	const { moons } = ref.system
	const moon = ENTITIES.moonOf(ref)
	const planet = { system: ref.system, entity: ENTITIES.hostOf(ref) }
	return [
		..._path({
			around: `Planet ${ENTITIES.name(planet)}`,
			axis: moons.distance[moon]!,
			eccentricity: moons.eccentricity[moon]!,
			inclination: moons.inclination[moon]!,
			years: moons.days[moon]! / UNITS.DAYS_PER_YEAR,
			mass: UNITS.earths(ENTITIES.worldOf(planet).mass + moons.mass[moon]!),
			length: UNITS.km,
			setting: [_zone(ENTITIES.sunOf(ref))],
		}),
		..._world(ref),
	]
}

function entity(ref: EntityRef): Stat[] {
	if (ENTITIES.isMoon(ref)) return _moon(ref)
	return ENTITIES.isStar(ref) ? _star(ref) : _body(ref)
}

function overview(system: System): Stat[] {
	const { stars, bodies, belts, moons } = system
	const kindCounts = ({ kind: kinds, count }: { kind: Uint8Array; count: number }) =>
		PLANET.KINDS.flatMap((label, index) =>
			index === PLANET.BELT ? [] : [{ label: TEXT.capitalize(label), value: String(kinds.subarray(0, count).filter((other) => other === index).length) }],
		)
	return [
		{
			label: "Stars",
			value: String(stars.count),
			inputs: Array.from({ length: stars.count }, (_, star) => ({
				label: ENTITIES.name({ system, entity: star }),
				value: spectralType({ system, entity: star }),
			})),
		},
		{
			label: "Planets",
			value: String(bodies.count - belts.count),
			inputs: kindCounts(bodies),
		},
		{ label: "Moons", value: String(moons.count), inputs: kindCounts(moons) },
		{
			label: "Belts",
			value: String(belts.count),
			inputs: [
				{ label: "Orbits filled", value: String(bodies.count) },
				{ label: "Planets", value: `− ${bodies.count - belts.count}` },
			],
		},
	]
}

export const SYSTEM_STATS = { kind, entity, overview }
