import { BIOSPHERE } from "@/model/biosphere"
import { CLIMATE } from "@/model/climate"
import { COLLISION } from "@/model/collision"
import type { Collision } from "@/model/collision/types"
import { GEOLOGY } from "@/model/geology"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { RINGS } from "@/model/rings"
import type { Rings } from "@/model/rings/types"
import { STAR } from "@/model/star"
import type { Stars } from "@/model/star/types"
import type { DesignationParams, EntityRef, Sun, World, WorldRow } from "@/model/system/entities/types"
import { REGIONS } from "@/model/system/regions"
import type { Regions } from "@/model/system/regions/types"
import type { System } from "@/model/system/types"
import { TEXT } from "@/shared/text"

const regionsByStars = new WeakMap<Stars, Regions>()
const NONE = -1
const FIRST_LETTER = 65
const FIRST_PLANET_LETTER = 98

function count({ stars, bodies, moons }: System): number {
	return stars.count + bodies.count + moons.count
}

function isStar({ system, entity }: EntityRef): boolean {
	return entity < system.stars.count
}

function isAdrift({ stars }: System): boolean {
	return stars.count === 0
}

function isRogue({ system, entity }: EntityRef): boolean {
	return isAdrift(system) && entity === STAR.PRIMARY
}

function isMoon({ system, entity }: EntityRef): boolean {
	return entity >= system.stars.count + system.bodies.count
}

function _isBody(ref: EntityRef): boolean {
	return !isStar(ref) && !isMoon(ref)
}

function moonOf({ system, entity }: EntityRef): number {
	return entity - system.stars.count - system.bodies.count
}

function bodyOf({ system, entity }: EntityRef): number {
	return entity - system.stars.count
}

function isBelt(ref: EntityRef): boolean {
	return _isBody(ref) && ref.system.bodies.kind[bodyOf(ref)] === PLANET.BELT
}

function beltOf(ref: EntityRef): number {
	return ref.system.belts.body.subarray(0, ref.system.belts.count).indexOf(bodyOf(ref))
}

function sharedHost(ref: EntityRef): number {
	if (!_isBody(ref)) return NONE
	const host = ref.system.bodies.sharedWith[bodyOf(ref)]!
	return host === NONE ? NONE : ref.system.stars.count + host
}

function isAsteroid(ref: EntityRef): boolean {
	const host = sharedHost(ref)
	return host !== NONE && isBelt({ system: ref.system, entity: host })
}

function isTrojan(ref: EntityRef): boolean {
	return _isBody(ref) && ref.system.bodies.trojanAngle[bodyOf(ref)] !== 0
}

function hostOf(ref: EntityRef): number {
	if (isStar(ref)) return ref.system.stars.parent[ref.entity]!
	if (isRogue(ref)) return NONE
	if (isMoon(ref)) return ref.system.stars.count + ref.system.moons.body[moonOf(ref)]!
	return Math.max(STAR.PRIMARY, ref.system.bodies.center[bodyOf(ref)]!)
}

function axisOf(ref: EntityRef): number {
	if (isMoon(ref)) return ref.system.moons.distance[moonOf(ref)]!
	return isStar(ref) ? ref.system.stars.axis[ref.entity]! : ref.system.bodies.axis[bodyOf(ref)]!
}

function childrenOf({ system, entity }: EntityRef): number[] {
	return Array.from({ length: count(system) }, (_, other) => other)
		.filter((other) => hostOf({ system, entity: other }) === entity && sharedHost({ system, entity: other }) === NONE)
		.sort((a, b) => axisOf({ system, entity: a }) - axisOf({ system, entity: b }))
}

function sharersOf({ system, entity }: EntityRef): number[] {
	return Array.from({ length: count(system) }, (_, other) => other).filter((other) => sharedHost({ system, entity: other }) === entity)
}

function _regionsOf(stars: Stars): Regions {
	const known = regionsByStars.get(stars)
	if (known) return known
	const regions = REGIONS.of(stars)
	regionsByStars.set(stars, regions)
	return regions
}

function sunOf(ref: EntityRef): Sun {
	const { stars, bodies, moons } = ref.system
	const body = isMoon(ref) ? moons.body[moonOf(ref)]! : bodyOf(ref)
	const place = { axis: bodies.axis[body]!, eccentricity: bodies.eccentricity[body]!, age: bodies.age[body]! }
	if (isAdrift(ref.system)) return { ...place, mass: 0, luminosity: 0, protostar: false }
	const regions = _regionsOf(stars)
	const region = regions.center.indexOf(bodies.center[body]!)
	const host = regions.host[region]!
	return {
		...place,
		mass: regions.mass[region]!,
		luminosity: regions.luminosity[region]!,
		protostar: STAR.isProtostar({ stars, star: host }),
	}
}

function rowOf(ref: EntityRef): WorldRow {
	return isMoon(ref) ? { worlds: ref.system.moons, row: moonOf(ref) } : { worlds: ref.system.bodies, row: bodyOf(ref) }
}

function worldOf(ref: EntityRef, sun = sunOf(ref)): World {
	const { worlds: source, row: index } = rowOf(ref)
	const type = source.type[index]!
	const chemistry = source.chemistry[index]!
	const adrift = isAdrift(ref.system)
	return {
		type,
		material: source.material[index]!,
		kind: source.kind[index]!,
		diameter: source.diameter[index]!,
		mass: source.mass[index]!,
		kelvin: adrift ? source.kelvin[index]! : ORBIT.kelvin(sun),
		surface: source.kelvin[index]!,
		hottest: source.hottest[index]!,
		heat: source.heat[index]!,
		thaw: source.kelvin[index]! - CLIMATE.FREEZING[chemistry]!,
		frozen: PLANET.freezes(type) && source.hottest[index]! < CLIMATE.FREEZING[chemistry]!,
		lock: source.lock[index]!,
		tilt: source.tilt[index]!,
		day: source.day[index]!,
		air: source.air[index]!,
		pressure: source.pressure[index]!,
		chemistry,
		water: source.water[index]!,
		age: sun.age,
		crusted: GEOLOGY.crusted({ size: source.size[index]!, age: sun.age }),
		adrift,
	}
}

function collisionOf(ref: EntityRef): Collision | null {
	if (!_isBody(ref) || isBelt(ref)) return null
	const { type, mass, diameter, life } = ref.system.bodies
	const body = bodyOf(ref)
	const happens = COLLISION.happens({ type: type[body]!, mass: mass[body]!, diameter: diameter[body]!, sapient: life[body]! >= BIOSPHERE.SAPIENCE })
	return happens ? COLLISION.of(worldOf(ref)) : null
}

function ringsOf(ref: EntityRef): Rings | null {
	if (!_isBody(ref) || isBelt(ref)) return null
	const { kind, mass, diameter } = ref.system.bodies
	const body = bodyOf(ref)
	const rings = RINGS.roll({ kind: kind[body]!, mass: mass[body]!, diameter: diameter[body]!, protostar: sunOf(ref).protostar })
	return rings && !collisionOf(ref) ? rings : null
}

function below(ref: EntityRef): number[] {
	return [...sharersOf(ref), ...childrenOf(ref)]
}

function listed({ system, entity }: EntityRef): number[] {
	return [entity, ...below({ system, entity }).flatMap((other) => listed({ system, entity: other }))]
}

function above(ref: EntityRef): number[] {
	if (ref.entity === STAR.PRIMARY) return []
	const trojan = sharedHost(ref)
	const host = trojan === NONE ? hostOf(ref) : trojan
	return [...above({ system: ref.system, entity: host }), host]
}

function _letter(star: number): string {
	return String.fromCharCode(FIRST_LETTER + star)
}

function _starName({ system, entity }: EntityRef): string {
	return system.stars.count === 1 ? "Star" : `Star ${_letter(entity)}`
}

function _centerPrefix(ref: EntityRef): string {
	if (ref.system.stars.count === 1) return ""
	const center = ref.system.bodies.center[bodyOf(ref)]!
	return center === REGIONS.BARYCENTER ? `${_letter(0)}${_letter(1)}` : _letter(center)
}

function name(ref: EntityRef): string {
	const { system, entity } = ref
	if (system.names) return system.names[entity]!
	if (isStar(ref)) return _starName(ref)
	if (isRogue(ref)) return "Planet"
	if (isMoon(ref)) {
		const planet = hostOf(ref)
		const place = TEXT.roman(childrenOf({ system, entity: planet }).indexOf(entity) + 1)
		return isAdrift(system) ? place : `${name({ system, entity: planet })} ${place}`
	}
	const host = sharedHost(ref)
	if (host !== NONE) {
		const angle = system.bodies.trojanAngle[bodyOf(ref)]!
		const shared = sharersOf({ system, entity: host }).filter((other) => system.bodies.trojanAngle[bodyOf({ system, entity: other })] === angle)
		if (angle === 0) return `${name({ system, entity: host })}-${shared.indexOf(entity) + 1}`
		const position = shared.length > 1 ? `-${shared.indexOf(entity) + 1}` : ""
		return `${name({ system, entity: host })} L${angle > 0 ? 4 : 5}${position}`
	}
	const belt = isBelt(ref)
	const { center } = system.bodies
	const body = bodyOf(ref)
	let place = 0
	for (let other = system.stars.count; other < entity; other++) {
		const before = { system, entity: other }
		if (center[bodyOf(before)] === center[body] && isBelt(before) === belt && sharedHost(before) === NONE) place++
	}
	const prefix = _centerPrefix(ref)
	return belt ? `${prefix} Belt ${place + 1}`.trim() : `${prefix}${String.fromCharCode(FIRST_PLANET_LETTER + place)}`
}

function designation({ within, ...ref }: DesignationParams): string {
	if (isRogue(ref)) return within
	if (ref.system.names) return name(ref)
	if (!isStar(ref)) return `${within} ${name(ref)}`
	return ref.system.stars.count === 1 ? within : `${within} ${_letter(ref.entity)}`
}

function label({ within, ...ref }: DesignationParams): string {
	if (isRogue(ref)) return `${within} (planet)`
	return isStar(ref) ? `${designation({ ...ref, within })} (star)` : `${name(ref)} (${isMoon(ref) ? "moon" : isAsteroid(ref) ? "asteroid" : "planet"})`
}

function centerLabel({ within, system, entity }: DesignationParams): string {
	const center = system.bodies.center[bodyOf({ system, entity })]!
	if (center !== REGIONS.BARYCENTER) return label({ within, system, entity: center })
	const pair = system.names ? `${system.names[0]} and ${system.names[1]}` : `${within} ${_letter(0)} and ${_letter(1)}`
	return `${pair} (stars)`
}

export const ENTITIES = {
	NONE,
	label,
	centerLabel,
	count,
	isStar,
	isAdrift,
	isRogue,
	isMoon,
	isBelt,
	bodyOf,
	moonOf,
	sunOf,
	rowOf,
	worldOf,
	collisionOf,
	ringsOf,
	beltOf,
	sharedHost,
	isAsteroid,
	isTrojan,
	sharersOf,
	hostOf,
	childrenOf,
	below,
	above,
	listed,
	name,
	designation,
}
