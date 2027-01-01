import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { RINGS } from "@/model/rings"
import { STAR } from "@/model/star"
import { SPECTRUM } from "@/model/star/spectrum"
import { BELTS } from "@/model/system/belts"
import { ENTITIES } from "@/model/system/entities"
import type { DesignationParams, EntityRef } from "@/model/system/entities/types"
import { HIERARCHY } from "@/model/system/hierarchy"
import { CONDITION_STATS } from "@/model/system/stats/conditions"
import { GROUND_STATS } from "@/model/system/stats/ground"
import { LIFE_STATS } from "@/model/system/stats/life"
import { SPIN_STATS } from "@/model/system/stats/spin"
import type { PathParams } from "@/model/system/stats/types"
import type { System } from "@/model/system/types"
import { YOUTH } from "@/model/youth"
import type { Stat, StatInput, Tint } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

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

function _path({ around, axis, eccentricity, inclination, years, mass, length, tint, setting }: PathParams): Stat[] {
	const period: Tint = { scale: "period", at: years * UNITS.DAYS_PER_YEAR }
	const direction = inclination > RETROGRADE_DEGREES ? "retrograde" : "prograde"
	return [
		{
			label: "Orbit",
			value: length(axis),
			tint,
			inputs: [
				{ label: "Around", value: around },
				{ label: "Nearest", value: length(axis * (1 - eccentricity)) },
				{ label: "Farthest", value: length(axis * (1 + eccentricity)) },
				{ label: "Eccentricity", value: TEXT.figure(eccentricity), tint: { scale: "eccentricity", at: eccentricity } },
				{ label: "Inclination", value: `${UNITS.degrees(inclination)}, ${direction}`, tint: { scale: "tilt", at: inclination } },
				...setting,
			],
		},
		{
			label: "Year",
			value: UNITS.years(years),
			tint: period,
			inputs: [
				{ label: "Orbit", value: length(axis), tint },
				{ label: "Mass it orbits with", value: mass },
			],
		},
	]
}

function _star(ref: DesignationParams): Stat[] {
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
		{
			label: "Mass",
			value: UNITS.suns(mass),
			inputs: [...typed, { label: hole ? "Disk diameter" : "Diameter", value: UNITS.suns(stars.diameter[star]!) }],
		},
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
			around: ENTITIES.label({ ...ref, entity: parent }),
			axis: stars.axis[star]!,
			eccentricity: stars.eccentricity[star]!,
			inclination: stars.inclination[star]!,
			years: stars.years[star]!,
			mass: UNITS.suns(pairs),
			length: UNITS.au,
			tint: { scale: "period", at: stars.years[star]! * UNITS.DAYS_PER_YEAR },
			setting: [],
		}),
	]
}

function _zone({ luminosity, axis }: { luminosity: number; axis: number }): Required<Omit<StatInput, "note">> {
	const zone = ORBIT.zone({ luminosity, axis })
	return { label: "Zone", value: TEXT.capitalize(ORBIT.ZONES[zone]!), tint: { scale: "zone", at: zone } }
}

function _belt(ref: EntityRef): Stat[] {
	const { belts } = ref.system
	const belt = ENTITIES.beltOf(ref)
	const shares: StatInput[] = [
		{ label: "Metal", value: `${belts.metal[belt]}%`, tint: { scale: "material", at: PLANET.METAL } },
		{ label: "Stone", value: `${belts.stone[belt]}%`, tint: { scale: "material", at: PLANET.ROCK } },
		{ label: "Carbon", value: `${belts.carbon[belt]}%`, tint: { scale: "material", at: PLANET.CARBON } },
		{ label: "Ice", value: `${belts.ice[belt]}%`, tint: { scale: "material", at: PLANET.ICE } },
	]
	const rest = { label: "Dust and the rest", value: `${_rest(ref)}%` }
	const sun = ENTITIES.sunOf(ref)
	const warmth = ORBIT.kelvin(sun)
	const frost: StatInput[] = [
		{ label: "Bare-rock warmth", value: UNITS.celsius(warmth), tint: { scale: "temperature", at: warmth } },
		{ label: "Ice lasts below", value: UNITS.celsius(BELTS.SNOW_KELVIN), tint: { scale: "temperature", at: BELTS.SNOW_KELVIN } },
	]
	return [
		{
			label: "Richness",
			value: String(belts.richness[belt]),
			inputs: [...shares, { label: "Bulk", value: String(belts.bulk[belt]) }],
		},
		...shares.map((share) => ({ ...share, inputs: share.label === "Ice" ? [rest, ...frost] : [rest] })),
		...(YOUTH.isForming(sun)
			? [
					{
						label: "Largest bodies",
						value: "Hundreds of planet seeds",
						inputs: [
							{ label: "System age", value: UNITS.billionYears(sun.age) },
							{ label: "Planets form after", value: UNITS.billionYears(YOUTH.FORMING_AGE) },
							{ label: "Largest about", value: UNITS.km(PLANET.LARGEST_SEED_KM) },
						],
					},
				]
			: []),
	]
}

function _width(ref: EntityRef): StatInput {
	const { inner, outer } = ref.system.belts
	const belt = ENTITIES.beltOf(ref)
	return { label: "Width", value: UNITS.au(outer[belt]! - inner[belt]!) }
}

function _rest(ref: EntityRef): number {
	const { metal, stone, carbon, ice } = ref.system.belts
	const belt = ENTITIES.beltOf(ref)
	return 100 - metal[belt]! - stone[belt]! - carbon[belt]! - ice[belt]!
}

function _size(ref: EntityRef): Stat {
	const { diameter, mass, material } = ENTITIES.worldOf(ref)
	const { worlds, row } = ENTITIES.rowOf(ref)
	const size = diameter / PLANET.EARTH_KM
	const bulk: Tint = { scale: "size", at: worlds.size[row]! }
	const heft: Tint = { scale: "mass", at: mass }
	const makeup: Tint = { scale: "material", at: material }
	return {
		label: "Size",
		value: UNITS.km(diameter),
		tint: bulk,
		inputs: [
			{ label: "Diameter", value: UNITS.earths(size), tint: bulk },
			{ label: "Mass", value: UNITS.earths(mass), tint: heft },
			{ label: "Volume", value: UNITS.earths(size ** 3), tint: bulk },
			{ label: "Density", value: UNITS.earths(mass / size ** 3), tint: makeup },
			{ label: "Gravity", value: `${TEXT.figure(PLANET.gravity({ mass, diameter }))} g`, tint: heft },
			{ label: "Composition", value: TEXT.capitalize(PLANET.MATERIALS[material]!), tint: makeup },
		],
	}
}

function _world(ref: DesignationParams): Stat[] {
	return [SPIN_STATS.of(ref), _size(ref), ...CONDITION_STATS.of(ref), ...GROUND_STATS.of(ref), ...LIFE_STATS.of(ref)]
}

function _rings(ref: EntityRef): StatInput[] {
	const rings = ENTITIES.ringsOf(ref)
	if (!rings) return []
	return [{ label: "Rings", value: `${TEXT.capitalize(RINGS.TIERS[rings.tier]!)}, ${TEXT.figure(rings.inner)} to ${TEXT.figure(rings.reach)} radii` }]
}

function _body(ref: DesignationParams): Stat[] {
	const { bodies } = ref.system
	const body = ENTITIES.bodyOf(ref)
	const { mass, luminosity } = ENTITIES.sunOf(ref)
	const axis = bodies.axis[body]!
	const belt = ENTITIES.isBelt(ref)
	const zone = _zone({ luminosity, axis })
	return [
		..._path({
			around: ENTITIES.centerLabel(ref),
			axis,
			eccentricity: bodies.eccentricity[body]!,
			inclination: bodies.inclination[body]!,
			years: bodies.years[body]!,
			mass: UNITS.suns(mass),
			length: UNITS.au,
			tint: zone.tint,
			setting: [...(belt ? [_width(ref)] : []), zone, ..._rings(ref)],
		}),
		...(belt ? _belt(ref) : _world(ref)),
	]
}

function _moon(ref: DesignationParams): Stat[] {
	const { moons } = ref.system
	const moon = ENTITIES.moonOf(ref)
	const planet = { system: ref.system, entity: ENTITIES.hostOf(ref) }
	return [
		..._path({
			around: ENTITIES.label({ ...ref, entity: planet.entity }),
			axis: moons.distance[moon]!,
			eccentricity: moons.eccentricity[moon]!,
			inclination: moons.inclination[moon]!,
			years: moons.days[moon]! / UNITS.DAYS_PER_YEAR,
			mass: UNITS.earths(ENTITIES.worldOf(planet).mass + moons.mass[moon]!),
			length: UNITS.km,
			tint: { scale: "period", at: moons.days[moon]! },
			setting: [_zone(ENTITIES.sunOf(ref))],
		}),
		..._world(ref),
	]
}

function entity(ref: DesignationParams): Stat[] {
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
