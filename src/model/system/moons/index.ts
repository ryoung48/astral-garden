import { CLIMATE } from "@/model/climate"
import { GEOLOGY } from "@/model/geology"
import { MOON } from "@/model/moon"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { CONDITIONS } from "@/model/system/conditions"
import type { AddParams, Candidate, Moons, PlaceParams, Reach, RollParams } from "@/model/system/moons/types"
import { TIDES } from "@/model/tides"
import { YOUTH } from "@/model/youth"
import { DICE } from "@/shared/dice"
import { UNITS } from "@/shared/units"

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
const DAY_STEP = 3
const PACKING_ROUNDING = 0.001
const TWIN_ECCENTRICITY = 0.005

function create(capacity: number): Moons {
	return {
		count: 0,
		body: new Uint16Array(capacity),
		kind: new Uint8Array(capacity),
		type: new Uint8Array(capacity),
		size: new Int8Array(capacity),
		diameter: new Float64Array(capacity),
		mass: new Float64Array(capacity),
		distance: new Float64Array(capacity),
		eccentricity: new Float64Array(capacity),
		inclination: new Float64Array(capacity),
		days: new Float64Array(capacity),
		...CONDITIONS.create(capacity),
	}
}

function _reach({ parent, axis, eccentricity, sun, count }: AddParams): Reach {
	const stable = ORBIT.hillRadius({ axis: axis * (1 - eccentricity), mass: parent.mass, hostMass: sun.mass }) / 2 / parent.diameter
	const span = Math.max(MIN_SPAN, Math.min(stable - INNERMOST, MAX_SPAN + count) / FARTHEST_SHARE)
	return { innermost: INNERMOST, stable, span, gap: Math.max(MIN_GAP, span * GAP_SHARE) }
}

function _candidate(params: RollParams): Candidate {
	const { rng, parent, reach } = params
	const moon = MOON.roll(params)
	const roche = Math.cbrt((2 * PLANET.densityOf(parent)) / PLANET.densityOf(moon)) / 2
	const roll = DICE.one(rng) + (reach.span < WIDE_SPAN ? 1 : 0)
	const share =
		roll <= 3 || MOON.isTwin({ parent, moon })
			? rng.uniform({ min: 0, max: 0.16 })
			: roll <= 5
				? rng.uniform({ min: 0.16, max: 0.5 })
				: rng.uniform({ min: 0.5, max: FARTHEST_SHARE })
	return {
		...moon,
		at: 0,
		range: RANGE_TO.findIndex((to) => share <= to),
		rolled: INNERMOST + reach.span * share,
		nearest: Math.max(roche * ROCHE_MARGIN, INNERMOST + reach.gap),
		radius: moon.diameter / parent.diameter / 2,
	}
}

function _place({ candidates, reach }: PlaceParams): Candidate[] {
	const placed: Candidate[] = []
	let taken = reach.innermost
	for (let range = 0; range < RANGES; range++) {
		const moons = candidates.filter((moon) => moon.range === range).sort((a, b) => a.nearest - b.nearest)
		const farthest = Math.min(reach.stable, INNERMOST + reach.span * RANGE_TO[range]!)
		let reserved = moons.reduce((sum, moon) => sum + moon.radius * 2 + reach.gap, 0)
		for (const moon of moons) {
			reserved -= moon.radius * 2 + reach.gap
			const from = Math.max(moon.nearest, INNERMOST + reach.span * RANGE_FROM[range]!, taken + moon.radius + reach.gap)
			const to = farthest - reserved - moon.radius
			if (to < from - PACKING_ROUNDING) continue
			moon.at = Math.min(Math.max(moon.rolled, from), to)
			placed.push(moon)
			taken = moon.at + moon.radius
		}
	}
	return placed
}

function _write(params: RollParams, moon: Candidate): void {
	const { rng, climates, moons, body, parent, reach, axis, sun, scorched } = params
	const distance = moon.at * parent.diameter
	const twin = MOON.isTwin({ parent, moon })
	const days = ORBIT.moonDays({ distance, mass: twin ? parent.mass + moon.mass : parent.mass })
	const zone = ORBIT.zone({ luminosity: sun.luminosity, axis })
	const kind = PLANET.kindOf(moon.size)
	const close = moon.range === INNER || moon.at <= CLOSE_DIAMETERS
	const rolled = MOON.rollType({ rng, parent, kind, size: moon.size, diameter: moon.diameter, zone, close, scorched })
	const material = PLANET.settleMaterial({ material: moon.material, mass: moon.mass, diameter: moon.diameter, spectral: sun.spectral })
	const setting = { rng: climates, sun, axis, type: rolled, kind, material, size: moon.size, diameter: moon.diameter, mass: moon.mass }
	let climate = CLIMATE.form(setting)

	const stretching = { rng, modifier: moon.range * 2 - (moon.size > 4 ? 6 : 0) + YOUTH.stretch(sun) }
	let eccentricity = ORBIT.eccentricity(stretching)
	const day = TIDES.rollDay({ rng: climates, step: DAY_STEP, extra: 0 })
	const tilt = ORBIT.tilt(climates)
	const grip = TIDES.grip({ size: moon.size, eccentricity, tilt, pressure: climate.pressure, age: sun.age })
	const modifier = grip + TIDES.planetPull({ diameters: moon.at, tilt, mass: parent.mass })
	const spin = TIDES.settle({ rng: climates, modifier, period: days * UNITS.HOURS_PER_DAY, lock: TIDES.PLANET, day, tilt, mutual: twin })
	if (spin.lock === TIDES.PLANET && eccentricity > 0.1) eccentricity = Math.min(eccentricity, ORBIT.eccentricity(stretching))
	if (twin) eccentricity = Math.min(eccentricity, TWIN_ECCENTRICITY)
	eccentricity = Math.min(eccentricity, 1 - INNERMOST / moon.at, reach.stable / moon.at - 1)

	const kneading = { planet: parent, moon, distance, days, eccentricity }
	let tidal = TIDES.heat(kneading)
	for (let tries = 0; tries < CALMING_TRIES && tidal > SHREDDING_HEAT; tries++) {
		kneading.eccentricity = rng.uniform({ min: 0, max: kneading.eccentricity / 2 })
		tidal = TIDES.heat(kneading)
	}
	if (tidal > SHREDDING_HEAT) return
	const heat = GEOLOGY.heat({ size: moon.size, age: sun.age, density: PLANET.densityOf(moon), moonSizes: 0, isMoon: true })
	const type = GEOLOGY.mature({ rng, type: rolled, kind, zone, tidal, heat, size: moon.size, sun })
	if (type !== rolled) {
		setting.type = type
		climate = CLIMATE.form(setting)
	}

	const row = moons.count++
	moons.body[row] = body
	moons.kind[row] = kind
	moons.type[row] = type
	moons.size[row] = moon.size
	moons.diameter[row] = moon.diameter
	moons.mass[row] = moon.mass
	moons.material[row] = material
	moons.distance[row] = distance
	moons.eccentricity[row] = kneading.eccentricity
	moons.inclination[row] = ORBIT.inclination(rng)
	moons.days[row] = days
	CONDITIONS.write({ worlds: moons, row, climate, spin, heat: heat + tidal })
}

function add(params: AddParams): void {
	const reach = _reach(params)
	if (params.count === 0 || reach.stable <= INNERMOST) return
	const { luminosity, age } = params.sun
	const rolling = { ...params, reach, luminosity, age, largest: YOUTH.largest(params.sun) }
	const candidates = Array.from({ length: params.count }, () => _candidate(rolling))
	for (const moon of _place({ candidates, reach })) _write(rolling, moon)
}

export const MOONS = { create, add }
