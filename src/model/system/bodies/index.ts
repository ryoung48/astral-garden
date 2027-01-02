import { BIOSPHERE } from "@/model/biosphere"
import { MOON } from "@/model/moon"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { STAR } from "@/model/star"
import { SPECTRUM } from "@/model/star/spectrum"
import type { StarRef } from "@/model/star/types"
import { BELTS } from "@/model/system/belts"
import type {
	AsteroidsParams,
	BeltParams,
	Bodies,
	ChunkParams,
	CrowdedParams,
	FillParams,
	OrbitParams,
	RecordParams,
	Settled,
	SettleParams,
	SharerParams,
	SlotParams,
	Spot,
	SurroundParams,
	YoungParams,
} from "@/model/system/bodies/types"
import { CONDITIONS } from "@/model/system/conditions"
import { HOMEWORLD } from "@/model/system/homeworld"
import { MOONS } from "@/model/system/moons"
import { REGIONS } from "@/model/system/regions"
import { SLOTS } from "@/model/system/slots"
import { YOUTH } from "@/model/youth"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"

const EDGE_ROUNDING = 1e-5
const SPACING_ROUNDING = 1e-6
const ALONE = -1
const TROJAN_ANGLE = 60
const MELTBALL_CHANCE = 0.2
const MOST_PER_YOUNG_SLOT = 18
const CROWDED_AXIS = 0.4
const MOST_ASTEROID_ECCENTRICITY = 0.25
const MOST_ASTEROID_TILT = 15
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
		age: new Float64Array(capacity),
		axis: new Float64Array(capacity),
		eccentricity: new Float64Array(capacity),
		inclination: new Float64Array(capacity),
		years: new Float64Array(capacity),
		sharedWith: new Int16Array(capacity).fill(ALONE),
		trojanAngle: new Int8Array(capacity),
		...CONDITIONS.create(capacity),
	}
}

function _scorchedSlots({ rng, stars, star }: StarRef & { rng: Rng }): number {
	return stars.luminosityClass[star] === SPECTRUM.III || stars.spectral[star] === SPECTRUM.WHITE_DWARF ? rng.randint({ min: 1, max: 3 }) : 0
}

function _clear({ regions, region, bands, previous, floor }: SettleParams, { axis, mass }: Spot): number {
	let clear = Math.max(axis, floor, ORBIT.nextClearAxis({ axis: previous.axis, innerMass: previous.mass, outerMass: mass, hostMass: regions.mass[region]! }))
	for (let band = 0; band < bands.from.length; band++) {
		if (clear >= bands.from[band]! && clear <= bands.to[band]!) clear = bands.to[band]! * REGIONS.TOUCHING_BANDS
	}
	return clear
}

function _settle(params: SettleParams): Settled | null {
	const { regions, region } = params
	const { kind, size, type, scorched, age } = params
	const luminosity = regions.luminosity[region]!
	const roll = (axis: number) => PLANET.roll({ rng: params.rng(), kind, size, type, scorched, age, axis, luminosity })
	const axis = _clear(params, { axis: params.axis, mass: roll(params.axis).mass })
	if (axis < regions.innermost[region]! * (1 - EDGE_ROUNDING) || axis > regions.outermost[region]! * (1 + EDGE_ROUNDING)) return null
	const planet = roll(axis)
	return _clear(params, { axis, mass: planet.mass }) > axis * (1 + SPACING_ROUNDING) ? null : { ...planet, axis }
}

function _orbit({ rng, stars, bodies, body, host, anomaly, stretch }: OrbitParams): void {
	const primary = { stars, star: host }
	const eccentricity = ORBIT.eccentricity({ rng, modifier: ANOMALY_ECCENTRICITY[anomaly]! + stretch })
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
	const { stream: rng, climates, sun, regions, region, bodies, moons, body, bands, spread, scorched, home } = params
	const axis = bodies.axis[body]!
	const parent = { kind: bodies.kind[body]!, size: bodies.size[body]!, diameter: bodies.diameter[body]!, mass: bodies.mass[body]! }
	const firstMoon = moons.count
	const count = YOUTH.isForming(sun) ? 0 : MOON.rollCount({ rng, size: parent.size, crowded: _crowded({ regions, region, bands, axis, spread }) })
	MOONS.add({ rng, climates, moons, body, parent, count, axis, eccentricity: bodies.eccentricity[body]!, sun, scorched })
	CONDITIONS.planet({ rng: climates, sun, bodies, moons, body, firstMoon, scorched, home })
}

function _record({ regions, region, bodies, sun, kind, size, planet }: RecordParams): number {
	const body = bodies.count++
	bodies.center[body] = regions.center[region]!
	bodies.kind[body] = kind
	bodies.type[body] = planet.type
	bodies.size[body] = size
	bodies.diameter[body] = planet.diameter
	bodies.mass[body] = planet.mass
	bodies.age[body] = sun.age
	bodies.material[body] = planet.material
	bodies.axis[body] = planet.axis
	bodies.years[body] = ORBIT.years({ axis: planet.axis, mass: regions.mass[region]! })
	bodies.inclination[body] = regions.inclination[region]!
	return body
}

function _addSharer(params: SharerParams): number {
	const { stream: rng, sun, bodies, body: host, axis } = params
	const { luminosity, age } = sun
	const planet = PLANET.roll({ ...params, rng, type: PLANET.ANY_TYPE, scorched: false, luminosity, age })
	const body = _record({ ...params, planet: { ...planet, axis } })
	bodies.sharedWith[body] = host
	return body
}

function _addTrojan(params: SlotParams): void {
	const { stream, climates, sun, bodies, moons, body: host } = params
	const axis = bodies.axis[host]!
	const rolled = PLANET.rollRockyKind({ rng: stream, zone: ORBIT.zone({ luminosity: sun.luminosity, axis }) })
	const { kind, size } = YOUTH.grow({ sun, kind: rolled, size: PLANET.rollSize({ rng: stream, kind: rolled }) })
	if (kind === PLANET.BELT) return
	const body = _addSharer({ ...params, kind, size, axis })
	bodies.eccentricity[body] = bodies.eccentricity[host]!
	bodies.inclination[body] = bodies.inclination[host]!
	bodies.trojanAngle[body] = DICE.one(stream) <= 3 ? -TROJAN_ANGLE : TROJAN_ANGLE
	CONDITIONS.planet({ rng: climates, sun, bodies, moons, body, firstMoon: moons.count, scorched: false })
}

function _addBelt({ stream, regions, region, slots, bodies, belts, sun, body, slot }: BeltParams): void {
	BELTS.add({
		rng: stream,
		belts,
		regions,
		region,
		body,
		axis: bodies.axis[body]!,
		spread: slots.spread[slot]!,
		age: sun.age,
		besideGiant: slots.kind[slot - 1] === SLOTS.GIANT || slots.kind[slot + 1] === SLOTS.GIANT,
		outermost: slot === slots.count - 1,
		vast: sun.primordial || YOUTH.isForming(sun),
	})
}

function _nearbyAxis({ stream, regions, region, slots, bodies, body, slot }: ChunkParams): number {
	const number = ORBIT.numberOf(bodies.axis[body]!) + ((DICE.two(stream) - 7) / 10) * slots.spread[slot]!
	return Math.max(regions.innermost[region]!, Math.min(regions.outermost[region]!, ORBIT.axisOf(number)))
}

function _addChunk(params: ChunkParams): void {
	const { stream, climates, stars, regions, region, bodies, moons, sun, size, stretch } = params
	const body = _addSharer({ ...params, kind: PLANET.kindOf(size), axis: _nearbyAxis(params) })
	const host = regions.host[region]!
	if (!regions.paired) _orbit({ rng: stream, stars, bodies, body, host, anomaly: SLOTS.ORDINARY, stretch: YOUTH.stretch(sun) + stretch })
	CONDITIONS.planet({ rng: climates, sun, bodies, moons, body, firstMoon: moons.count, scorched: false })
}

function _surroundYoung(params: YoungParams): void {
	const { stream, bodies, sun, body, chunks } = params
	if (sun.protostar) {
		const planet = { ...PLANET.EMPTY_BELT, axis: bodies.axis[body]! }
		_addBelt({ ...params, body: _record({ ...params, kind: PLANET.BELT, size: PLANET.NO_SIZE, planet }) })
	}
	for (let chunk = 0; chunk < chunks; chunk++) {
		const size = YOUTH.chunkSize({ sun, die: DICE.one(stream) })
		if (size >= 0) _addChunk({ ...params, size, stretch: YOUTH.CHUNK_STRETCH })
	}
	if (sun.primordial && DICE.one(stream) === 6) {
		_addChunk({ ...params, size: Math.min(YOUTH.largest(sun), DICE.one(stream)), stretch: YOUTH.NEIGHBOR_STRETCH })
	}
}

function fill(params: FillParams): void {
	const { rng: streamOf, stars, regions, region, slots, bodies, draft } = params
	const host = regions.host[region]!
	const sun = CONDITIONS.sunlight({ stars, regions, region })
	const { luminosity, age } = sun
	const stream = streamOf("bodies")
	const bands = regions.paired ? { from: new Float64Array(0), to: new Float64Array(0) } : REGIONS.bands({ stars, star: host })
	let scorched = _scorchedSlots({ rng: stream, stars, star: host })
	let previous = { axis: 0, mass: 0 }
	let floor = 0
	let first = true
	const end = draft ? slots.home + 1 : slots.count
	for (let slot = 0; slot < end; slot++) {
		const slotKind = slots.kind[slot]!
		if (slotKind === SLOTS.EMPTY) continue
		let axis = ORBIT.axisOf(slots.number[slot]!)
		const zone = ORBIT.zone({ luminosity, axis })
		const home = slot === slots.home
		const rolled = home
			? PLANET.TERRESTRIAL
			: slotKind === SLOTS.GIANT
				? PLANET.JOVIAN
				: slotKind === SLOTS.BELT
					? PLANET.BELT
					: PLANET.rollRockyKind({ rng: stream, zone })
		const rolledSize = home ? HOMEWORLD.rollSize(stream) : PLANET.rollSize({ rng: stream, kind: rolled })
		const { kind, size, chunks } = YOUTH.grow({ sun, kind: rolled, size: rolledSize })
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
		const body = _record({ regions, region, bodies, sun, kind, size, planet: settled })
		floor = settled.axis
		if (kind === PLANET.BELT) {
			_addBelt({ ...params, stream, sun, body, slot })
			continue
		}
		previous = settled
		if (!regions.paired) _orbit({ rng: stream, stars, bodies, body, host, anomaly: slots.anomaly[slot]!, stretch: YOUTH.stretch(sun) })
		const climates = streamOf(`climate:${slot}`)
		if (home || !draft) {
			_surround({ ...params, stream: streamOf(`moons:${slot}`), climates, sun, body, bands, spread: slots.spread[slot]!, scorched: burned, home })
		}
		if (home) {
			bodies.life[body] = BIOSPHERE.SAPIENCE
			bodies.ecology[body] = BIOSPHERE.HOMEWORLD
		}
		for (let trojan = 0; trojan < slots.trojans[slot]!; trojan++) _addTrojan({ ...params, stream, climates, sun, body })
		if (YOUTH.isYoung(sun)) _surroundYoung({ ...params, stream: streamOf(`youth:${slot}`), climates, sun, body, slot, chunks })
	}
}

function addAsteroids({ rng, climates, stars, regions, bodies, belts, moons }: AsteroidsParams): void {
	for (let belt = 0; belt < belts.count; belt++) {
		const host = belts.body[belt]!
		const region = regions.center.indexOf(bodies.center[host]!)
		const sun = CONDITIONS.sunlight({ stars, regions, region })
		const count = BELTS.rollAsteroids({ rng, belts, belt })
		for (let asteroid = 0; asteroid < count; asteroid++) {
			const axis = rng.uniform({ min: belts.inner[belt]!, max: belts.outer[belt]! })
			const planet = { ...PLANET.asteroid({ rng, material: BELTS.rollMaterial({ rng, belts, belt }) }), axis }
			const body = _record({ regions, region, bodies, sun, kind: PLANET.DWARF, size: 0, planet })
			bodies.sharedWith[body] = host
			bodies.eccentricity[body] = rng.uniform({ min: 0, max: MOST_ASTEROID_ECCENTRICITY })
			bodies.inclination[body] = bodies.inclination[host]! + rng.uniform({ min: 0, max: MOST_ASTEROID_TILT })
			CONDITIONS.planet({ rng: climates, sun, bodies, moons, body, firstMoon: moons.count, scorched: false })
		}
	}
}

export const BODIES = { ALONE, MOST_PER_YOUNG_SLOT, create, fill, addAsteroids }
