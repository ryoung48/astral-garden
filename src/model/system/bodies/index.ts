import { BIOSPHERE } from "@/model/biosphere"
import { MOON } from "@/model/moon"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { STAR } from "@/model/star"
import { SPECTRUM } from "@/model/star/spectrum"
import type { StarRef } from "@/model/star/types"
import { BELTS } from "@/model/system/belts"
import type { Bodies, CrowdedParams, FillParams, OrbitParams, Settled, SettleParams, SurroundParams, TrojanParams } from "@/model/system/bodies/types"
import { CONDITIONS } from "@/model/system/conditions"
import { HOMEWORLD } from "@/model/system/homeworld"
import { MOONS } from "@/model/system/moons"
import { REGIONS } from "@/model/system/regions"
import { SLOTS } from "@/model/system/slots"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"

const NOT_TROJAN = -1
const TROJAN_ANGLE = 60
const MELTBALL_CHANCE = 0.2
const MOONLESS_AGE = 0.002
const CROWDED_AXIS = 0.4
const ANOMALY_ECCENTRICITY = Uint8Array.of(0, 2, 5, 2, 2)

function create(capacity: number): Bodies {
	return {
		count: 0,
		center: new Int8Array(capacity),
		kind: new Uint8Array(capacity),
		type: new Uint8Array(capacity),
		size: new Int8Array(capacity),
		diameter: new Float64Array(capacity),
		mass: new Float64Array(capacity),
		axis: new Float64Array(capacity),
		eccentricity: new Float64Array(capacity),
		inclination: new Float64Array(capacity),
		years: new Float64Array(capacity),
		trojanOf: new Int16Array(capacity).fill(NOT_TROJAN),
		trojanAngle: new Int8Array(capacity),
		...CONDITIONS.create(capacity),
	}
}

function _scorchedSlots({ rng, stars, star }: StarRef & { rng: Rng }): number {
	return stars.luminosityClass[star] === SPECTRUM.III || stars.spectral[star] === SPECTRUM.WHITE_DWARF ? rng.randint({ min: 1, max: 3 }) : 0
}

function _clear({ regions, region, bands, previous, floor, axis, mass }: SettleParams & { mass: number }): number {
	let clear = Math.max(axis, floor, ORBIT.nextClearAxis({ axis: previous.axis, innerMass: previous.mass, outerMass: mass, hostMass: regions.mass[region]! }))
	for (let band = 0; band < bands.from.length; band++) {
		if (clear >= bands.from[band]! && clear <= bands.to[band]!) clear = bands.to[band]! * REGIONS.TOUCHING_BANDS
	}
	return clear
}

function _settle(params: SettleParams): Settled | null {
	const { regions, region } = params
	const roll = (axis: number) => PLANET.roll({ ...params, rng: params.rng(), axis, luminosity: regions.luminosity[region]! })
	const axis = _clear({ ...params, mass: roll(params.axis).mass })
	if (axis < regions.innermost[region]! || axis > regions.outermost[region]!) return null
	const planet = roll(axis)
	return _clear({ ...params, axis, mass: planet.mass }) > axis ? null : { ...planet, axis }
}

function _orbit({ rng, stars, bodies, body, host, anomaly }: OrbitParams): void {
	const primary = { stars, star: host }
	const youth = STAR.isProtostar(primary) ? 2 : STAR.isPrimordial(primary) ? 1 : 0
	const eccentricity = ORBIT.eccentricity({ rng, modifier: ANOMALY_ECCENTRICITY[anomaly]! + youth })
	bodies.eccentricity[body] = Math.min(eccentricity, Math.max(0, 1 - STAR.radius(primary) / bodies.axis[body]!))
	if (anomaly === SLOTS.INCLINED || anomaly === SLOTS.RETROGRADE) {
		bodies.inclination[body] = (DICE.one(rng) + 2) * 10 + rng.randint({ min: 0, max: 9 }) + (anomaly === SLOTS.RETROGRADE ? 90 : 0)
	} else bodies.inclination[body] = ORBIT.inclination(rng)
}

function _crowded({ regions, region, bands, axis, spread }: CrowdedParams): boolean {
	const number = ORBIT.numberOf(axis)
	const near = (edge: number) => Math.abs(number - ORBIT.numberOf(edge)) <= spread
	const ceiling = regions.outermost[region]!
	return axis < CROWDED_AXIS || bands.from.some(near) || bands.to.some(near) || (ceiling < REGIONS.FARTHEST && near(ceiling))
}

function _surround(params: SurroundParams): void {
	const { stream: rng, climates, sun, bodies, moons, body, scorched, home } = params
	const axis = bodies.axis[body]!
	const parent = { kind: bodies.kind[body]!, size: bodies.size[body]!, diameter: bodies.diameter[body]!, mass: bodies.mass[body]! }
	const firstMoon = moons.count
	const count = sun.age < MOONLESS_AGE ? 0 : MOON.rollCount({ rng, size: parent.size, crowded: _crowded({ ...params, axis }) })
	MOONS.add({ rng, climates, moons, body, parent, count, axis, eccentricity: bodies.eccentricity[body]!, sun, scorched })
	CONDITIONS.planet({ rng: climates, sun, bodies, moons, body, firstMoon, scorched, home })
}

function _addTrojan({ stream, climates, sun, bodies, moons, body: host }: TrojanParams): void {
	const body = bodies.count++
	const axis = bodies.axis[host]!
	const { luminosity, age } = sun
	const kind = PLANET.rollRockyKind({ rng: stream, zone: ORBIT.zone({ luminosity, axis }) })
	const size = PLANET.rollSize({ rng: stream, kind })
	const planet = PLANET.roll({ rng: stream, kind, size, type: PLANET.ANY_TYPE, scorched: false, axis, luminosity, age })
	for (const column of [bodies.center, bodies.axis, bodies.eccentricity, bodies.inclination, bodies.years]) column[body] = column[host]!
	bodies.kind[body] = kind
	bodies.size[body] = size
	bodies.type[body] = planet.type
	bodies.diameter[body] = planet.diameter
	bodies.mass[body] = planet.mass
	bodies.material[body] = planet.material
	bodies.trojanOf[body] = host
	bodies.trojanAngle[body] = DICE.one(stream) <= 3 ? -TROJAN_ANGLE : TROJAN_ANGLE
	CONDITIONS.planet({ rng: climates, sun, bodies, moons, body, firstMoon: moons.count, scorched: false })
}

function fill(params: FillParams): void {
	const { rng: streamOf, stars, regions, region, slots, bodies, belts } = params
	const host = regions.host[region]!
	const sun = CONDITIONS.sunlight({ stars, regions, region })
	const { luminosity, age } = sun
	const stream = streamOf("bodies")
	const bands = regions.paired ? { from: new Float64Array(0), to: new Float64Array(0) } : REGIONS.bands({ stars, star: host })
	let scorched = _scorchedSlots({ rng: stream, stars, star: host })
	let previous = { axis: 0, mass: 0 }
	let floor = 0
	let first = true
	for (let slot = 0; slot < slots.count; slot++) {
		const slotKind = slots.kind[slot]!
		if (slotKind === SLOTS.EMPTY) continue
		let axis = ORBIT.axisOf(slots.number[slot]!)
		const zone = ORBIT.zone({ luminosity, axis })
		const home = slot === slots.home
		const kind = home
			? PLANET.TERRESTRIAL
			: slotKind === SLOTS.GIANT
				? PLANET.JOVIAN
				: slotKind === SLOTS.BELT
					? PLANET.BELT
					: PLANET.rollRockyKind({ rng: stream, zone })
		const size = home ? HOMEWORLD.rollSize(stream) : PLANET.rollSize({ rng: stream, kind })
		let type: number = home ? HOMEWORLD.TECTONIC : PLANET.ANY_TYPE
		if (first && zone === ORBIT.EPISTELLAR && kind === PLANET.DWARF && stream.random() <= MELTBALL_CHANCE) {
			const hot = ORBIT.heatedAxis({ luminosity, kelvin: stream.uniform({ min: 1000, max: 2000 }) })
			if (hot > regions.innermost[region]!) {
				axis = hot
				type = PLANET.MELTBALL
			}
		}
		first = false
		const burned = scorched-- > 0
		const settled = _settle({
			rng: () => streamOf(`physical:${slot}`),
			regions,
			region,
			bands,
			previous,
			floor,
			axis,
			kind,
			size,
			type,
			scorched: burned,
			age,
		})
		if (!settled) continue
		const body = bodies.count++
		bodies.center[body] = regions.center[region]!
		bodies.kind[body] = kind
		bodies.type[body] = settled.type
		bodies.size[body] = size
		bodies.diameter[body] = settled.diameter
		bodies.mass[body] = settled.mass
		bodies.material[body] = settled.material
		bodies.axis[body] = settled.axis
		bodies.years[body] = ORBIT.years({ axis: settled.axis, mass: regions.mass[region]! })
		bodies.inclination[body] = regions.inclination[region]!
		floor = settled.axis
		if (kind === PLANET.BELT) {
			BELTS.add({
				rng: stream,
				belts,
				regions,
				region,
				body,
				axis: settled.axis,
				spread: slots.spread[slot]!,
				age,
				besideGiant: slots.kind[slot - 1] === SLOTS.GIANT || slots.kind[slot + 1] === SLOTS.GIANT,
				outermost: slot === slots.count - 1,
				primordial: sun.primordial,
			})
			continue
		}
		previous = settled
		if (!regions.paired) _orbit({ rng: stream, stars, bodies, body, host, anomaly: slots.anomaly[slot]! })
		const climates = streamOf(`climate:${slot}`)
		_surround({ ...params, stream: streamOf(`moons:${slot}`), climates, sun, body, bands, spread: slots.spread[slot]!, scorched: burned, home })
		if (home) {
			bodies.life[body] = BIOSPHERE.SAPIENCE
			bodies.ecology[body] = BIOSPHERE.HOMEWORLD
		}
		for (let trojan = 0; trojan < slots.trojans[slot]!; trojan++) _addTrojan({ ...params, stream, climates, sun, body })
	}
}

export const BODIES = { create, fill }
