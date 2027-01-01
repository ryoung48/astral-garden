import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import type { HeatParams, LockParams, MoonPullParams, PlanetPullParams, Spin, StarPullParams } from "@/model/tides/types"
import { DICE } from "@/shared/dice"

const HEAT_SCALE = 10.83
const LOCKED_ROLL = 12

function grip({ size, eccentricity, tilt, dense, age }: Spin): number {
	let modifier = Math.ceil(size / 3)
	if (eccentricity > 0.1) modifier -= Math.floor(eccentricity * 10)
	if (tilt > 30) modifier -= 2
	if (tilt >= 60 && tilt <= 120) modifier -= 4
	if (tilt >= 80 && tilt <= 100) modifier -= 4
	if (dense) modifier -= 2
	return modifier + (age < 1 ? -2 : age < 10 ? 2 : 4)
}

function starPull({ axis, hostMass, moonSizes }: StarPullParams): number {
	const number = ORBIT.numberOf(axis)
	const closeness = number < 1 ? 4 + Math.floor(10 * (1 - number)) : number < 2 ? 4 : number < 3 ? 1 : -Math.floor(number * 2)
	const weight = hostMass < 0.5 ? -2 : hostMass < 1 ? -1 : hostMass < 5 ? 1 : 2
	return closeness + weight - moonSizes - 4
}

function moonPull({ size, diameters, siblings }: MoonPullParams): number {
	const closeness = diameters < 5 ? 5 + Math.ceil((5 - diameters) * 5) : diameters < 10 ? 4 : diameters < 20 ? 2 : diameters < 40 ? 1 : diameters > 60 ? -6 : 0
	return size - 10 + closeness - 2 * siblings
}

function planetPull({ diameters, tilt, mass }: PlanetPullParams): number {
	const distance = diameters > 20 ? Math.floor(diameters / 20) : 0
	return 6 - distance - (tilt > 90 ? 2 : 0) + (mass <= 10 ? 2 : mass < 100 ? 4 : mass < 1000 ? 6 : 8)
}

function locks({ rng, modifier }: LockParams): boolean {
	if (DICE.two(rng) + modifier < LOCKED_ROLL) return false
	const broken = DICE.two(rng) === LOCKED_ROLL
	return !broken || DICE.two(rng) === LOCKED_ROLL
}

function heat({ planet, moon, distance, days, eccentricity }: HeatParams): number {
	const reach = distance / 1e6
	const squared = reach * reach
	const pull = HEAT_SCALE * planet.mass ** 2 * (moon.diameter / PLANET.EARTH_KM) ** 2 * eccentricity ** 2
	return pull / (squared * squared * reach * days * PLANET.densityOf(moon))
}

export const TIDES = { grip, starPull, moonPull, planetPull, locks, heat }
