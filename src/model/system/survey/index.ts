import type { Habitat } from "@/model/biosphere/types"
import { COLLISION } from "@/model/collision"
import { CONTINENTS } from "@/model/continents"
import type { Continents } from "@/model/continents/types"
import { GEOLOGY } from "@/model/geology"
import { HABITABILITY } from "@/model/habitability"
import type { Setting } from "@/model/habitability/types"
import { PLANET } from "@/model/planet"
import { SEISMOLOGY } from "@/model/seismology"
import { STAR } from "@/model/star"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import { SURGES } from "@/model/system/surges"
import type { Heating, Quakes, Tide } from "@/model/system/survey/types"
import { TIDES } from "@/model/tides"
import { RANDOM } from "@/shared/random"
import type { Rng } from "@/shared/random/types"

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

function _tides(ref: EntityRef): Tide[] {
	const { stars, bodies, moons } = ref.system
	const body = _planetRow(ref)
	const { axis, mass } = ENTITIES.sunOf(ref)
	const own = _moonsOf(ref)
	const firstMoon = own[0] ?? 0
	const found: Tide[] = []
	const moon = ENTITIES.isMoon(ref) ? ENTITIES.moonOf(ref) : SURGES.NONE
	SURGES.each({ bodies, moons, body, moon, firstMoon, endMoon: firstMoon + own.length, axis, hostMass: mass }, (meters, source, row) => {
		const entity = source === SURGES.STAR ? Math.max(STAR.PRIMARY, row) : stars.count + row + (source === SURGES.MOON ? bodies.count : 0)
		found.push({ entity, meters })
	})
	return found.sort((a, b) => b.meters - a.meters)
}

function _residual(ref: EntityRef): number {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const isMoon = ENTITIES.isMoon(ref)
	const moonSizes = isMoon ? 0 : _moonsOf(ref).reduce((sum, moon) => sum + ref.system.moons.size[moon]!, 0)
	const density = PLANET.densityOf({ mass: worlds.mass[row]!, diameter: worlds.diameter[row]! })
	return GEOLOGY.heat({ size: worlds.size[row]!, age: ENTITIES.sunOf(ref).age, density, moonSizes, isMoon })
}

function _heating(ref: EntityRef): Heating {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const heat = worlds.heat[row]!
	const residual = Math.min(heat, _residual(ref))
	return { residual, flexing: heat - residual, surge: worlds.surge[row]! }
}

function _impact(ref: EntityRef): number {
	const collision = ENTITIES.collisionOf(ref)
	return collision ? COLLISION.shock(collision) : 0
}

function kneading(ref: EntityRef): number {
	const { flexing, surge } = _heating(ref)
	return SEISMOLOGY.regime(flexing + surge)
}

function quakes(ref: EntityRef): Quakes {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const { residual, flexing, surge } = _heating(ref)
	const tides = _tides(ref)
	const impact = _impact(ref)
	const calm = worlds.heat[row]! + surge
	const stress = calm + impact
	const crust = SEISMOLOGY.crust({
		rng: _stream({ stage: "crust", ref }),
		kind: worlds.kind[row]!,
		type: worlds.type[row]!,
		chemistry: worlds.chemistry[row]!,
		water: worlds.water[row]!,
		kelvin: worlds.kelvin[row]!,
		gravity: PLANET.gravity(ENTITIES.worldOf(ref)),
		age: ENTITIES.sunOf(ref).age,
		stress: calm,
	})
	return { residual, flexing, tides, surge, impact, stress, regime: SEISMOLOGY.regime(stress), crust }
}

function continents(ref: EntityRef): Continents {
	return CONTINENTS.roll({ rng: _stream({ stage: "continents", ref }), water: ENTITIES.worldOf(ref).water })
}

function _bombarded(ref: EntityRef): boolean {
	const { bodies, belts } = ref.system
	const planet = _planetRow(ref)
	const axis = bodies.axis[planet]!
	const reach = axis * bodies.eccentricity[planet]!
	for (let belt = 0; belt < belts.count; belt++) {
		const near = belts.outer[belt]! >= axis - reach && belts.inner[belt]! <= axis + reach
		if (near && bodies.center[belts.body[belt]!] === bodies.center[planet]) return true
	}
	return false
}

function habitat(ref: EntityRef): Habitat {
	const { worlds, row } = ENTITIES.rowOf(ref)
	return {
		age: ENTITIES.sunOf(ref).age,
		air: worlds.air[row]!,
		thickness: worlds.thickness[row]!,
		hazards: worlds.hazards[row]!,
		liquid: worlds.liquid[row]!,
		kelvin: worlds.kelvin[row]!,
		hottest: worlds.hottest[row]!,
		coldest: worlds.coldest[row]!,
	}
}

function setting(ref: EntityRef): Setting {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const surge = worlds.surge[row]!
	const impact = _impact(ref)
	return {
		stress: worlds.heat[row]! + surge + impact,
		surge,
		size: worlds.size[row]!,
		air: worlds.air[row]!,
		thickness: worlds.thickness[row]!,
		hazards: worlds.hazards[row]!,
		liquid: worlds.liquid[row]!,
		kelvin: worlds.kelvin[row]!,
		hottest: worlds.hottest[row]!,
		coldest: worlds.coldest[row]!,
		gravity: PLANET.gravity({ mass: worlds.mass[row]!, diameter: worlds.diameter[row]! }),
		facesStar: worlds.lock[row] === TIDES.STAR,
		bombarded: _bombarded(ref),
		colliding: impact > 0,
	}
}

function habitability(ref: EntityRef): number {
	return ENTITIES.isStar(ref) || ENTITIES.isBelt(ref) ? 0 : HABITABILITY.score(setting(ref))
}

function faced(ref: EntityRef): number {
	const { stars, bodies, moons } = ref.system
	const own = _moonsOf(ref)
	const firstMoon = own[0]!
	return stars.count + bodies.count + SURGES.facing({ bodies, moons, body: ENTITIES.bodyOf(ref), firstMoon, endMoon: firstMoon + own.length })
}

export const SURVEY = { quakes, kneading, continents, habitat, setting, habitability, faced }
