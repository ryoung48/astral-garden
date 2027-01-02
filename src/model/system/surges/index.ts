import { ORBIT } from "@/model/orbit"
import type { FacingParams, RaiseParams, SurgeParams, Visit } from "@/model/system/surges/types"
import { TIDES } from "@/model/tides"
import { UNITS } from "@/shared/units"

const STAR = 0
const PLANET = 1
const MOON = 2
const NONE = -1

function facing({ bodies, moons, body, firstMoon, endMoon }: FacingParams): number {
	if (bodies.lock[body] !== TIDES.MOON) return NONE
	const turn = bodies.day[body]! / UNITS.HOURS_PER_DAY
	const gap = (moon: number) => Math.abs(moons.days[moon]! - turn)
	let best = firstMoon
	for (let moon = firstMoon + 1; moon < endMoon; moon++) if (gap(moon) < gap(best)) best = moon
	return best
}

function each(params: SurgeParams, visit: Visit): void {
	const { bodies, moons, body, moon, firstMoon, endMoon, axis, hostMass } = params
	const isMoon = moon !== NONE
	const worlds = isMoon ? moons : bodies
	const row = isMoon ? moon : body
	const lock = worlds.lock[row]!
	const bulk = { mass: worlds.mass[row]!, diameter: worlds.diameter[row]! }
	const meters = (raise: RaiseParams) => TIDES.surge({ ...bulk, ...raise })
	if (hostMass > 0 && lock !== TIDES.STAR) {
		const distance = axis * (1 - bodies.eccentricity[body]!) * ORBIT.AU_KM
		visit({ source: STAR, row: bodies.center[body]!, meters: meters({ raiserMass: hostMass * ORBIT.EARTHS_PER_SUN, distance }) })
	}
	if (isMoon && lock !== TIDES.PLANET) {
		const distance = moons.distance[moon]! * (1 - moons.eccentricity[moon]!)
		visit({ source: PLANET, row: body, meters: meters({ raiserMass: bodies.mass[body]!, distance }) })
	}
	const faced = isMoon ? moon : facing(params)
	for (let other = firstMoon; other < endMoon; other++) {
		if (other === faced) continue
		const distance = isMoon ? Math.abs(moons.distance[other]! - moons.distance[moon]!) : moons.distance[other]! * (1 - moons.eccentricity[other]!)
		visit({ source: MOON, row: other, meters: meters({ raiserMass: moons.mass[other]!, distance }) })
	}
}

function total(params: SurgeParams): number {
	let sum = 0
	each(params, ({ meters }) => {
		sum += meters
	})
	return sum
}

export const SURGES = { NONE, STAR, PLANET, MOON, facing, each, total }
