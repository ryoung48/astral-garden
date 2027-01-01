import { CONTINENTS } from "@/model/continents"
import type { Continents } from "@/model/continents/types"
import { GEOLOGY } from "@/model/geology"
import type { Setting } from "@/model/habitability/types"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { SEISMOLOGY } from "@/model/seismology"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { Quakes, Tide } from "@/model/system/survey/types"
import { TIDES } from "@/model/tides"
import { RANDOM } from "@/shared/random"
import type { Rng } from "@/shared/random/types"
import { UNITS } from "@/shared/units"

const NEVER = -1

function _stream({ stage, ref }: { stage: string; ref: EntityRef }): Rng {
	return RANDOM.create(RANDOM.seedToNumber(`${stage}:${PLANET.seedOf(ENTITIES.worldOf(ref))}`))
}

function _planetRow(ref: EntityRef): number {
	return ENTITIES.isMoon(ref) ? ref.system.moons.body[ENTITIES.moonOf(ref)]! : ENTITIES.bodyOf(ref)
}

function _moonsOf(ref: EntityRef): number[] {
	const { body, count } = ref.system.moons
	const planet = _planetRow(ref)
	return Array.from({ length: count }, (_, moon) => moon).filter((moon) => body[moon] === planet)
}

function _lockedMoon(ref: EntityRef): number {
	const { worlds, row } = ENTITIES.rowOf(ref)
	if (ENTITIES.isMoon(ref) || worlds.lock[row] !== TIDES.MOON) return NEVER
	const turn = worlds.day[row]! / UNITS.HOURS_PER_DAY
	const gap = (moon: number) => Math.abs(ref.system.moons.days[moon]! - turn)
	return _moonsOf(ref).reduce((best, moon) => (best === NEVER || gap(moon) < gap(best) ? moon : best), NEVER)
}

function _tides(ref: EntityRef): Tide[] {
	const { stars, bodies, moons } = ref.system
	const { worlds, row } = ENTITIES.rowOf(ref)
	const planet = _planetRow(ref)
	const lock = worlds.lock[row]!
	const sun = ENTITIES.sunOf(ref)
	const bulk = { mass: worlds.mass[row]!, diameter: worlds.diameter[row]! }
	const raised = ({ entity, raiserMass, distance }: { entity: number; raiserMass: number; distance: number }) => ({
		entity,
		meters: TIDES.surge({ ...bulk, raiserMass, distance }),
	})
	const moonEntity = (moon: number) => stars.count + bodies.count + moon
	const found: Tide[] = []
	if (lock !== TIDES.STAR) {
		const nearest = sun.axis * (1 - bodies.eccentricity[planet]!) * ORBIT.AU_KM
		found.push(raised({ entity: Math.max(0, bodies.center[planet]!), raiserMass: sun.mass * ORBIT.EARTHS_PER_SUN, distance: nearest }))
	}
	if (!ENTITIES.isMoon(ref)) {
		const facing = _lockedMoon(ref)
		for (const moon of _moonsOf(ref)) {
			if (moon === facing) continue
			found.push(raised({ entity: moonEntity(moon), raiserMass: moons.mass[moon]!, distance: moons.distance[moon]! * (1 - moons.eccentricity[moon]!) }))
		}
		return found
	}
	if (lock !== TIDES.PLANET) {
		const nearest = moons.distance[row]! * (1 - moons.eccentricity[row]!)
		found.push(raised({ entity: stars.count + planet, raiserMass: bodies.mass[planet]!, distance: nearest }))
	}
	for (const moon of _moonsOf(ref)) {
		if (moon === row) continue
		found.push(raised({ entity: moonEntity(moon), raiserMass: moons.mass[moon]!, distance: Math.abs(moons.distance[moon]! - moons.distance[row]!) }))
	}
	return found
}

function _residual(ref: EntityRef): number {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const isMoon = ENTITIES.isMoon(ref)
	const moonSizes = isMoon ? 0 : _moonsOf(ref).reduce((sum, moon) => sum + ref.system.moons.size[moon]!, 0)
	const density = PLANET.densityOf({ mass: worlds.mass[row]!, diameter: worlds.diameter[row]! })
	return GEOLOGY.heat({ size: worlds.size[row]!, age: ENTITIES.sunOf(ref).age, density, moonSizes, isMoon })
}

function quakes(ref: EntityRef): Quakes {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const residual = Math.min(worlds.heat[row]!, _residual(ref))
	const heat = worlds.heat[row]!
	const tides = _tides(ref).sort((a, b) => b.meters - a.meters)
	const surge = tides.reduce((sum, { meters }) => sum + meters, 0)
	const stress = heat + surge
	const crust = SEISMOLOGY.crust({
		rng: _stream({ stage: "crust", ref }),
		kind: worlds.kind[row]!,
		type: worlds.type[row]!,
		chemistry: worlds.chemistry[row]!,
		water: worlds.water[row]!,
		kelvin: worlds.kelvin[row]!,
		gravity: PLANET.gravity(ENTITIES.worldOf(ref)),
		age: ENTITIES.sunOf(ref).age,
		stress,
	})
	return { residual, flexing: heat - residual, tides, surge, stress, regime: SEISMOLOGY.regime(stress), crust }
}

function continents(ref: EntityRef): Continents {
	return CONTINENTS.roll({ rng: _stream({ stage: "continents", ref }), water: ENTITIES.worldOf(ref).water })
}

function _bombarded(ref: EntityRef): boolean {
	const { bodies, belts } = ref.system
	const planet = _planetRow(ref)
	const axis = bodies.axis[planet]!
	const reach = axis * bodies.eccentricity[planet]!
	return belts.body
		.subarray(0, belts.count)
		.some((body, belt) => bodies.center[body] === bodies.center[planet] && belts.outer[belt]! >= axis - reach && belts.inner[belt]! <= axis + reach)
}

function setting(ref: EntityRef): Setting {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const { stress, surge } = quakes(ref)
	return {
		stress,
		surge,
		size: worlds.size[row]!,
		air: worlds.air[row]!,
		thickness: worlds.thickness[row]!,
		hazards: worlds.hazards[row]!,
		liquid: worlds.liquid[row]!,
		kelvin: worlds.kelvin[row]!,
		hottest: worlds.hottest[row]!,
		coldest: worlds.coldest[row]!,
		gravity: PLANET.gravity(ENTITIES.worldOf(ref)),
		facesStar: worlds.lock[row] === TIDES.STAR,
		bombarded: _bombarded(ref),
	}
}

export const SURVEY = { quakes, continents, setting }
