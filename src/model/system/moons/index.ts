import { GEOLOGY } from "@/model/geology"
import { MOON } from "@/model/moon"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import type { AddParams, Candidate, Moons, Placed, PlaceParams, Reach, RollParams, WriteParams } from "@/model/system/moons/types"
import { TIDES } from "@/model/tides"
import { DICE } from "@/shared/dice"

const INNERMOST = 2
const MIN_GAP = 0.6
const GAP_SHARE = 0.03
const MIN_SPAN = 0.25
const MAX_SPAN = 200
const FARTHEST_SHARE = 1.1
const WIDE_SPAN = 60
const RANGE_FROM = Float64Array.of(0, 0.16, 0.5, 1)
const RANGE_TO = Float64Array.of(0.16, 0.5, 1, FARTHEST_SHARE)
const RANGES = RANGE_FROM.length
const INNER = 0
const CLOSE_DIAMETERS = 8
const ROCHE_MARGIN = 1.2
const SHREDDING_HEAT = 5000
const CALMING_TRIES = 8

function create(capacity: number): Moons {
	return {
		count: 0,
		body: new Uint8Array(capacity),
		kind: new Uint8Array(capacity),
		type: new Uint8Array(capacity),
		size: new Int8Array(capacity),
		diameter: new Float64Array(capacity),
		mass: new Float64Array(capacity),
		distance: new Float64Array(capacity),
		eccentricity: new Float64Array(capacity),
		inclination: new Float64Array(capacity),
		days: new Float64Array(capacity),
	}
}

function _reach({ parent, axis, eccentricity, hostMass, count }: AddParams): Reach {
	const stable = ORBIT.hillRadius({ axis: axis * (1 - eccentricity), mass: parent.mass, hostMass }) / 2 / parent.diameter
	const span = Math.max(MIN_SPAN, Math.min(stable - INNERMOST, MAX_SPAN + count) / FARTHEST_SHARE)
	return { innermost: INNERMOST, stable, span, gap: Math.max(MIN_GAP, span * GAP_SHARE) }
}

function _candidate(params: RollParams): Candidate {
	const { rng, parent, reach } = params
	const moon = MOON.roll(params)
	const roche = Math.cbrt((2 * PLANET.densityOf(parent)) / PLANET.densityOf(moon)) / 2
	const roll = DICE.one(rng) + (reach.span < WIDE_SPAN ? 1 : 0)
	const share =
		roll <= 3 ? rng.uniform({ min: 0, max: 0.16 }) : roll <= 5 ? rng.uniform({ min: 0.16, max: 0.5 }) : rng.uniform({ min: 0.5, max: FARTHEST_SHARE })
	return {
		...moon,
		range: RANGE_TO.findIndex((to) => share <= to),
		rolled: INNERMOST + reach.span * share,
		nearest: Math.max(roche * ROCHE_MARGIN, INNERMOST + reach.gap),
		radius: moon.diameter / parent.diameter / 2,
	}
}

function _place({ candidates, reach }: PlaceParams): Placed[] {
	const placed: Placed[] = []
	let taken = reach.innermost
	for (let range = 0; range < RANGES; range++) {
		const moons = candidates.filter((moon) => moon.range === range).sort((a, b) => a.nearest - b.nearest)
		const farthest = Math.min(reach.stable, INNERMOST + reach.span * RANGE_TO[range]!)
		let reserved = moons.reduce((sum, moon) => sum + moon.radius * 2 + reach.gap, 0)
		for (const moon of moons) {
			reserved -= moon.radius * 2 + reach.gap
			const from = Math.max(moon.nearest, INNERMOST + reach.span * RANGE_FROM[range]!, taken + moon.radius + reach.gap)
			const to = farthest - reserved - moon.radius
			if (to <= from) continue
			const at = Math.min(Math.max(moon.rolled, from), to)
			placed.push({ ...moon, at })
			taken = at + moon.radius
		}
	}
	return placed
}

function _eccentricity({ rng, parent, reach, moon, age }: WriteParams): number {
	const roll = () => ORBIT.eccentricity({ rng, modifier: moon.range * 2 - (moon.size > 4 ? 6 : 0) })
	const rolled = roll()
	const tilt = ORBIT.tilt(rng)
	const modifier =
		TIDES.grip({ size: moon.size, eccentricity: rolled, tilt, dense: false, age }) + TIDES.planetPull({ diameters: moon.at, tilt, mass: parent.mass })
	const settled = TIDES.locks({ rng, modifier }) && rolled > 0.1 ? Math.min(rolled, roll()) : rolled
	return Math.min(settled, 1 - INNERMOST / moon.at, reach.stable / moon.at - 1)
}

function _write(params: WriteParams): void {
	const { rng, moons, body, parent, moon, axis, luminosity, age, scorched } = params
	const distance = moon.at * parent.diameter
	const days = ORBIT.moonDays({ distance, mass: parent.mass })
	const heat = (eccentricity: number) => TIDES.heat({ planet: parent, moon, distance, days, eccentricity })
	let eccentricity = _eccentricity(params)
	for (let tries = 0; tries < CALMING_TRIES && heat(eccentricity) > SHREDDING_HEAT; tries++) {
		eccentricity = rng.uniform({ min: 0, max: eccentricity / 2 })
	}
	const tidal = heat(eccentricity)
	if (tidal > SHREDDING_HEAT) return
	const zone = ORBIT.zone({ luminosity, axis })
	const kind = PLANET.kindOf(moon.size)
	const close = moon.range === INNER || moon.at <= CLOSE_DIAMETERS
	const type = MOON.rollType({ ...moon, rng, parent, kind, zone, close, scorched })
	const internal = GEOLOGY.heat({ size: moon.size, age, density: PLANET.densityOf(moon), moonSizes: 0, isMoon: true })
	const row = moons.count++
	moons.body[row] = body
	moons.kind[row] = kind
	moons.type[row] = GEOLOGY.settle({ rng, type, kind, zone, tidal, heat: internal })
	moons.size[row] = moon.size
	moons.diameter[row] = moon.diameter
	moons.mass[row] = moon.mass
	moons.distance[row] = distance
	moons.eccentricity[row] = eccentricity
	moons.inclination[row] = ORBIT.inclination(rng)
	moons.days[row] = days
}

function add(params: AddParams): void {
	const reach = _reach(params)
	if (params.count === 0 || reach.stable <= INNERMOST) return
	const candidates = Array.from({ length: params.count }, () => _candidate({ ...params, reach }))
	for (const moon of _place({ candidates, reach })) _write({ ...params, reach, moon })
}

export const MOONS = { create, add }
