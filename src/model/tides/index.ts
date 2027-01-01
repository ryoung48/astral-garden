import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import type { DayParams, Grip, HeatParams, MoonPullParams, PlanetPullParams, SettleParams, Spin, StarPullParams, SurgeParams } from "@/model/tides/types"
import { DICE } from "@/shared/dice"

const HEAT_SCALE = 10.83
const LOCKED_ROLL = 12
const RESONANT_ROLL = 11
const SLOWED = Float64Array.of(1.5, 2, 3, 5)
const FIRST_SLOWED_ROLL = 5
const HOURS_PER_DAY = 24
const METERS_PER_KM = 1000
const LONG_DAY = 40
const THICK_BAR = 2.5

const LOCKS = ["free", "3:2 resonance", "its star", "its planet", "its moon"] as const
const NOTES = [
	"It spins freely, so its day is not tied to its orbit.",
	"It turns three times for every two orbits.",
	"One side always faces its star, in endless day, and the other is always dark.",
	"One side always faces its planet, as our Moon faces Earth.",
	"The same side always faces one of its moons.",
] as const
const FREE = 0
const RESONANT = 1
const STAR = 2
const PLANET_LOCK = 3
const MOON = 4

function grip({ size, eccentricity, tilt, pressure, age }: Grip): number {
	let modifier = Math.ceil(size / 3)
	if (eccentricity > 0.1) modifier -= Math.floor(eccentricity * 10)
	if (tilt > 30) modifier -= 2
	if (tilt >= 60 && tilt <= 120) modifier -= 4
	if (tilt >= 80 && tilt <= 100) modifier -= 4
	if (pressure > THICK_BAR) modifier -= 2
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

function rollDay({ rng, step, extra }: DayParams): number {
	let turn = (DICE.two(rng) - 2) * step + 2 + DICE.one(rng) + extra
	let day = turn
	while (turn > LONG_DAY && DICE.one(rng) >= 5) {
		turn = (DICE.two(rng) - 2) * step + DICE.one(rng)
		day += turn
	}
	return day * rng.uniform({ min: 0.95, max: 1.05 })
}

function chance(pull: number): number {
	return DICE.odds(LOCKED_ROLL - pull)
}

function settle({ rng, modifier, period, lock, day, tilt }: SettleParams): Spin {
	let roll = DICE.two(rng) + modifier
	if (roll >= LOCKED_ROLL && DICE.two(rng) === LOCKED_ROLL) roll = DICE.two(rng)
	const upright = tilt > 3 ? DICE.two(rng) / 10 : tilt
	if (roll >= LOCKED_ROLL) return { day: period, tilt: upright, lock, pull: modifier }
	if (roll === RESONANT_ROLL) return { day: (period * 2) / 3, tilt: upright, lock: RESONANT, pull: modifier }
	if (roll === 10) return { day: DICE.one(rng) * 10 * HOURS_PER_DAY, tilt: tilt < 90 ? 180 - tilt : tilt, lock: FREE, pull: modifier }
	if (roll === 9) return { day: DICE.one(rng) * 5 * HOURS_PER_DAY, tilt, lock: FREE, pull: modifier }
	return { day: roll >= FIRST_SLOWED_ROLL ? day * SLOWED[roll - FIRST_SLOWED_ROLL]! : day, tilt, lock: FREE, pull: modifier }
}

function surge({ mass, diameter, raiserMass, distance }: SurgeParams): number {
	const radius = diameter / 2
	return (raiserMass / mass) * radius * (radius / distance) ** 3 * METERS_PER_KM
}

function heat({ planet, moon, distance, days, eccentricity }: HeatParams): number {
	const reach = distance / 1e6
	const squared = reach * reach
	const pull = HEAT_SCALE * planet.mass ** 2 * (moon.diameter / PLANET.EARTH_KM) ** 2 * eccentricity ** 2
	return pull / (squared * squared * reach * days * PLANET.densityOf(moon))
}

export const TIDES = {
	LOCKS,
	NOTES,
	FREE,
	RESONANT,
	STAR,
	PLANET: PLANET_LOCK,
	MOON,
	grip,
	starPull,
	moonPull,
	planetPull,
	rollDay,
	chance,
	settle,
	surge,
	heat,
}
