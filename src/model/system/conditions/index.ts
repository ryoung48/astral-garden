import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import type { Sunlight } from "@/model/climate/types"
import { GASES } from "@/model/gases"
import { GEOLOGY } from "@/model/geology"
import { MOON } from "@/model/moon"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { STAR } from "@/model/star"
import { SPECTRUM } from "@/model/star/spectrum"
import type {
	BlanketOfParams,
	ClimateParams,
	Conditions,
	Frost,
	PlanetParams,
	SeismicOfParams,
	SettleParams,
	SunlightParams,
	TwinOfParams,
	WriteParams,
} from "@/model/system/conditions/types"
import { SURGES } from "@/model/system/surges"
import { TIDES } from "@/model/tides"
import type { Spin } from "@/model/tides/types"
import { YOUTH } from "@/model/youth"
import { RANDOM } from "@/shared/random"
import { UNITS } from "@/shared/units"

const ACHERONIAN = PLANET.type("acheronian")
const JANI_LITHIC = PLANET.type("jani-lithic")
const VESPERIAN = PLANET.type("vesperian")
const PROTO_TERRESTRIAL = PLANET.type("proto-terrestrial")
const TELLURIC = PLANET.type("telluric")
const ARID = PLANET.type("arid")
const ROCKBALL = PLANET.type("rockball")
const HEBEAN = PLANET.type("hebean")
const DRIED = new Map([
	[PLANET.type("oceanic"), ARID],
	[PLANET.type("tectonic"), ARID],
	[PLANET.type("snowball"), ROCKBALL],
	[PLANET.type("panthalassic"), PLANET.type("helian")],
])
const HOTTEST_TIDE = 1500
const WARMEST_FROST = 200
const COLLAPSE_SHARE = 0.1
const SETTLED_SHARE = 0.99
const DAY_STEP = 4
const JOVIAN_DAY_STEP = 2
const NO_TWIN = -1
const CHLORINE_CHANCE = 0.1

function create(capacity: number): Conditions {
	return {
		material: new Uint8Array(capacity),
		tilt: new Float32Array(capacity),
		day: new Float32Array(capacity),
		lock: new Uint8Array(capacity),
		pull: new Int8Array(capacity),
		air: new Uint8Array(capacity),
		thickness: new Uint8Array(capacity),
		oddity: new Uint8Array(capacity),
		hazards: new Uint8Array(capacity),
		pressure: new Float32Array(capacity),
		chemistry: new Uint8Array(capacity),
		liquid: new Uint8Array(capacity),
		water: new Float32Array(capacity),
		albedo: new Float32Array(capacity),
		greenhouse: new Float32Array(capacity),
		heat: new Float32Array(capacity),
		surge: new Float32Array(capacity),
		kelvin: new Float32Array(capacity),
		hottest: new Float32Array(capacity),
		coldest: new Float32Array(capacity),
		life: new Uint8Array(capacity),
		luck: new Uint8Array(capacity),
		ecology: new Uint8Array(capacity),
	}
}

function sunlight({ stars, regions, region }: SunlightParams): Sunlight {
	const star = regions.host[region]!
	const luminosityClass = stars.luminosityClass[star]!
	return {
		luminosity: regions.luminosity[region]!,
		mass: regions.mass[region]!,
		age: stars.age[star]!,
		spectral: stars.spectral[star]!,
		protostar: STAR.isProtostar({ stars, star }),
		primordial: STAR.isPrimordial({ stars, star }),
		irradiated: luminosityClass === SPECTRUM.PULSAR || luminosityClass === SPECTRUM.MAGNETAR,
	}
}

function _writeClimate({ worlds, row, climate }: ClimateParams): void {
	worlds.air[row] = climate.air
	worlds.thickness[row] = climate.thickness
	worlds.oddity[row] = climate.oddity
	worlds.hazards[row] = climate.hazards
	worlds.pressure[row] = climate.pressure
	worlds.chemistry[row] = climate.chemistry
	worlds.liquid[row] = climate.liquid
	worlds.water[row] = climate.water
	worlds.albedo[row] = climate.albedo
	worlds.greenhouse[row] = climate.greenhouse
}

function write({ worlds, row, climate, spin, heat }: WriteParams): void {
	worlds.tilt[row] = spin.tilt
	worlds.day[row] = spin.day
	worlds.lock[row] = spin.lock
	worlds.pull[row] = spin.pull
	worlds.heat[row] = heat
	_writeClimate({ worlds, row, climate })
}

function _freezeOut({ worlds, row, sun }: SettleParams, kept: Frost): Frost {
	const { place, warmth } = kept
	const air = worlds.air[row]!
	if (air === ATMOSPHERE.VACUUM || air === ATMOSPHERE.GAS || warmth.kelvin > WARMEST_FROST) return kept
	const { pressure, greenhouse } = place
	const bars = GASES.partials({
		air,
		pressure,
		greenhouse,
		age: sun.age,
		warmth: ORBIT.kelvin(place),
		kelvin: warmth.kelvin,
		life: BIOSPHERE.STERILE,
		type: worlds.type[row]!,
		material: worlds.material[row]!,
		diameter: worlds.diameter[row]!,
		mass: worlds.mass[row]!,
		thickness: worlds.thickness[row]!,
		oddity: worlds.oddity[row]!,
		hazards: worlds.hazards[row]!,
		chemistry: worlds.chemistry[row]!,
		liquid: worlds.liquid[row]!,
		water: worlds.water[row]!,
	})
	let left = pressure
	let next = GASES.unfrozen({ bars, kelvin: warmth.kelvin })
	if (next > pressure * COLLAPSE_SHARE) return kept
	let frosted = place
	let cooled = warmth
	while (next < left * SETTLED_SHARE) {
		left = next
		frosted = { ...place, molten: false, pressure: left, greenhouse: greenhouse * Math.sqrt(left / pressure) }
		cooled = CLIMATE.warm(frosted)
		next = GASES.unfrozen({ bars, kelvin: cooled.kelvin })
	}
	const atmosphere = ATMOSPHERE.thinned({ air, hazards: worlds.hazards[row]!, pressure: left })
	worlds.air[row] = atmosphere.air
	worlds.thickness[row] = atmosphere.thickness
	worlds.oddity[row] = atmosphere.oddity
	worlds.hazards[row] = atmosphere.hazards
	worlds.pressure[row] = atmosphere.pressure
	worlds.greenhouse[row] = frosted.greenhouse
	return { place: frosted, warmth: cooled }
}

function seismicOf({ worlds, row }: SeismicOfParams): number {
	return worlds.heat[row]! + Math.min(HOTTEST_TIDE, worlds.surge[row]!)
}

function blanketOf({ worlds, row, luminosity }: BlanketOfParams): number {
	if (luminosity > 0 || worlds.kind[row] === PLANET.JOVIAN) return 1
	const gravity = PLANET.gravity({ mass: worlds.mass[row]!, diameter: worlds.diameter[row]! })
	return CLIMATE.blanket({ air: worlds.air[row]!, pressure: worlds.pressure[row]!, gravity })
}

function _settle(params: SettleParams): void {
	const { worlds, row, sun, axis, eccentricity, years, rng, scorched, glow = 0 } = params
	if (GEOLOGY.melts({ kind: worlds.kind[row]!, stress: worlds.heat[row]! + worlds.surge[row]! })) worlds.type[row] = PLANET.MELTBALL
	const blanket = blanketOf({ worlds, row, luminosity: sun.luminosity })
	const formed = {
		luminosity: sun.luminosity,
		axis,
		eccentricity,
		years,
		tilt: worlds.tilt[row]!,
		day: worlds.day[row]!,
		facesStar: worlds.lock[row] === TIDES.STAR,
		heat: (seismicOf({ worlds, row }) + glow) * blanket,
		albedo: worlds.albedo[row]!,
		greenhouse: worlds.greenhouse[row]!,
		liquid: worlds.liquid[row]!,
		pressure: worlds.pressure[row]!,
		molten: worlds.liquid[row] === MAKEUP.MOLTEN,
	}
	const frost = _freezeOut(params, { place: formed, warmth: CLIMATE.warm(formed) })
	const { place } = frost
	let { warmth } = frost
	if (warmth.kelvin > CLIMATE.BOILING_AWAY && worlds.liquid[row] !== MAKEUP.MOLTEN && worlds.kind[row] !== PLANET.JOVIAN) {
		warmth = CLIMATE.warm({ ...place, liquid: MAKEUP.MOLTEN, molten: true })
		worlds.liquid[row] = MAKEUP.MOLTEN
		worlds.water[row] = 0
		if (blanket > 1 && worlds.kind[row] === PLANET.TERRESTRIAL) worlds.type[row] = TELLURIC
	}
	const before = worlds.liquid[row]!
	const seas = CLIMATE.seas({ chemistry: worlds.chemistry[row]!, liquid: before, water: worlds.water[row]!, pressure: place.pressure, kelvin: warmth.kelvin })
	worlds.chemistry[row] = seas.chemistry
	worlds.liquid[row] = seas.liquid
	worlds.water[row] = seas.water
	if (seas.liquid !== before) {
		warmth = CLIMATE.warm({ ...place, liquid: seas.liquid, molten: false })
		worlds.type[row] = DRIED.get(worlds.type[row]!) ?? worlds.type[row]!
	}
	worlds.kelvin[row] = warmth.kelvin
	worlds.hottest[row] = warmth.hottest
	worlds.coldest[row] = warmth.coldest
	const biosphere = BIOSPHERE.roll({
		kelvin: warmth.kelvin,
		hottest: warmth.hottest,
		coldest: warmth.coldest,
		rng,
		scorched,
		age: sun.age,
		air: worlds.air[row]!,
		thickness: worlds.thickness[row]!,
		hazards: worlds.hazards[row]!,
		liquid: worlds.liquid[row]!,
	})
	worlds.life[row] = biosphere.life
	worlds.luck[row] = biosphere.luck
	worlds.ecology[row] = biosphere.ecology
	worlds.air[row] = biosphere.air
}

function _settleMoon(params: SettleParams): void {
	const { worlds, row, rng, sun, axis } = params
	const kind = worlds.kind[row]!
	const bulk = { size: worlds.size[row]!, diameter: worlds.diameter[row]!, mass: worlds.mass[row]! }
	const residual = GEOLOGY.heat({ size: bulk.size, age: sun.age, density: PLANET.densityOf(bulk), moonSizes: 0, isMoon: true })
	const strain = { stress: worlds.heat[row]! + worlds.surge[row]!, residual }
	const type = GEOLOGY.surged({ rng, type: worlds.type[row]!, kind, ...strain })
	if (type !== worlds.type[row]) {
		worlds.type[row] = type
		_writeClimate({ worlds, row, climate: CLIMATE.form({ rng, sun, axis, type, kind, material: worlds.material[row]!, ...bulk }) })
	}
	_settle(params)
	if (worlds.type[row] === ROCKBALL && GEOLOGY.isKneaded(strain)) worlds.type[row] = HEBEAN
}

function _twinOf({ bodies, moons, body, firstMoon }: TwinOfParams): number {
	const parent = { mass: bodies.mass[body]!, diameter: bodies.diameter[body]! }
	for (let moon = firstMoon; moon < moons.count; moon++) {
		if (MOON.isTwin({ parent, moon: { mass: moons.mass[moon]!, diameter: moons.diameter[moon]! } })) return moon
	}
	return NO_TWIN
}

function _moonSizes({ moons, firstMoon }: Pick<PlanetParams, "moons" | "firstMoon">): number {
	let sum = 0
	for (let moon = firstMoon; moon < moons.count; moon++) sum += moons.size[moon]!
	return sum
}

function _spin({ rng, sun, bodies, moons, body, firstMoon }: PlanetParams, pressure: number): Spin {
	const size = bodies.size[body]!
	const jovian = bodies.kind[body] === PLANET.JOVIAN
	const day = TIDES.rollDay({ rng, step: jovian ? JOVIAN_DAY_STEP : DAY_STEP, extra: Math.floor(sun.age / 2) })
	const tilt = ORBIT.tilt(rng)
	let pull = TIDES.starPull({ axis: bodies.axis[body]!, hostMass: sun.mass, moonSizes: _moonSizes({ moons, firstMoon }) })
	let period = bodies.years[body]! * UNITS.DAYS_PER_YEAR
	let lock: number = TIDES.STAR
	const twin = _twinOf({ bodies, moons, body, firstMoon })
	if (twin !== NO_TWIN) {
		period = moons.days[twin]!
		lock = TIDES.MOON
	} else if (!jovian && size > 0) {
		let facing = 0
		for (let moon = firstMoon; moon < moons.count; moon++) facing += Number(moons.lock[moon] === TIDES.PLANET)
		for (let moon = firstMoon; moon < moons.count; moon++) {
			if (moons.lock[moon] !== TIDES.PLANET) continue
			const diameters = moons.distance[moon]! / bodies.diameter[body]!
			const moonPull = TIDES.moonPull({ size: moons.size[moon]!, diameters, siblings: facing - 1 })
			if (moonPull < pull) continue
			pull = moonPull
			period = moons.days[moon]!
			lock = TIDES.MOON
		}
	}
	const modifier = pull + TIDES.grip({ size, eccentricity: bodies.eccentricity[body]!, tilt, pressure, age: sun.age })
	return TIDES.settle({ rng, modifier, period: period * UNITS.HOURS_PER_DAY, lock, day, tilt, mutual: twin !== NO_TWIN })
}

function _lockedType({ type, kind, sun, axis }: { type: number; kind: number; sun: Sunlight; axis: number }): number {
	if (kind !== PLANET.TERRESTRIAL || type === ACHERONIAN || type === PROTO_TERRESTRIAL) return type
	return ORBIT.zone({ luminosity: sun.luminosity, axis }) === ORBIT.EPISTELLAR ? JANI_LITHIC : VESPERIAN
}

function planet(params: PlanetParams): void {
	const { rng, sun, bodies, moons, body, firstMoon, home, envelope } = params
	const kind = bodies.kind[body]!
	const size = bodies.size[body]!
	const bulk = { mass: bodies.mass[body]!, diameter: bodies.diameter[body]! }
	const axis = bodies.axis[body]!
	const moonSizes = _moonSizes({ moons, firstMoon })
	const heat = GEOLOGY.heat({ size, age: sun.age, density: PLANET.densityOf(bulk), moonSizes, isMoon: false })
	const zone = ORBIT.zone({ luminosity: sun.luminosity, axis })
	const type = GEOLOGY.mature({ rng, type: bodies.type[body]!, kind, zone, tidal: 0, heat, size, sun })
	const material = PLANET.settleMaterial({ ...bulk, material: bodies.material[body]!, spectral: sun.spectral })
	bodies.material[body] = material
	const setting = { rng, sun, axis, type, kind, size, material, home, envelope, mass: bulk.mass, diameter: bulk.diameter }
	let climate = CLIMATE.form(setting)
	const spin = _spin(params, climate.pressure)
	if (spin.lock === TIDES.STAR) setting.type = _lockedType({ type, kind, sun, axis })
	bodies.type[body] = setting.type
	if (setting.type !== type) climate = CLIMATE.form(setting)
	const facing = spin.lock === TIDES.STAR || spin.lock === TIDES.MOON
	if (facing && bodies.trojanAngle[body] === 0 && bodies.eccentricity[body]! > 0.1) {
		bodies.eccentricity[body] = Math.min(bodies.eccentricity[body]!, ORBIT.eccentricity({ rng, modifier: YOUTH.stretch(sun) }))
	}
	write({ worlds: bodies, row: body, climate, spin, heat: kind === PLANET.JOVIAN ? 0 : heat })
	const orbit = { sun, axis, eccentricity: bodies.eccentricity[body]!, years: bodies.years[body]!, rng, scorched: params.scorched }
	const surging = { bodies, moons, body, moon: SURGES.NONE, firstMoon, endMoon: moons.count, axis, hostMass: sun.mass }
	if (kind !== PLANET.JOVIAN) bodies.surge[body] = SURGES.total(surging)
	for (let moon = firstMoon; moon < moons.count; moon++) {
		surging.moon = moon
		moons.surge[moon] = SURGES.total(surging)
	}
	const glow = kind === PLANET.JOVIAN && sun.luminosity === 0 ? GEOLOGY.giantKelvin({ mass: bulk.mass, age: sun.age }) : 0
	_settle({ ...orbit, worlds: bodies, row: body, glow })
	if (bodies.type[body] === VESPERIAN && !home) {
		const own = RANDOM.create(RANDOM.seedToNumber(`chlorine:${PLANET.seedOf(bulk)}`))
		if (own.random() < CHLORINE_CHANCE) {
			climate = CLIMATE.form({ ...setting, rng: own, type: VESPERIAN, chlorinated: true })
			write({ worlds: bodies, row: body, climate, spin, heat })
			_settle({ ...orbit, rng: own, worlds: bodies, row: body })
		}
	}
	const settling = { ...orbit, worlds: moons, row: firstMoon }
	for (; settling.row < moons.count; settling.row++) _settleMoon(settling)
}

export const CONDITIONS = { create, sunlight, write, seismicOf, blanketOf, planet }
