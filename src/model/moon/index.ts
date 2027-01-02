import type { CountParams, MirrorParams, Moon, MoonParams, MoonSizeParams, MoonTypeParams, RolledSize, TwinParams } from "@/model/moon/types"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import { DICE } from "@/shared/dice"

const MOST_PER_GIANT = 18
const MOST_PER_ROCKY = 6
const ROUND_KM = 400
const MIN_SHARE = 0.25
const MAX_SHARE = 0.5

const COUNT_LARGEST = Int8Array.of(0, 2, 9, 15, 16, 18)
const COUNT_DICE = Uint8Array.of(0, 1, 2, 2, 3, 4)
const COUNT_LESS = Uint8Array.of(0, 5, 8, 6, 7, 6)

const ASTEROID = PLANET.type("asteroid")
const HEBEAN = PLANET.type("hebean")
const GEO_TIDAL = PLANET.type("geo-tidal")
const ARID = PLANET.type("arid")
const HELIAN_DWARFS = [
	PLANET.mix(["rockball", 15], ["hebean", 2], ["geo-tidal", 1]),
	PLANET.mix(["rockball", 5], ["geo-cyclic", 1]),
	PLANET.mix(["snowball", 2], ["rockball", 1]),
]
const JOVIAN_DWARFS = [
	HELIAN_DWARFS[0]!,
	PLANET.mix(["rockball", 12], ["geo-cyclic", 3], ["hebean", 2], ["geo-tidal", 1]),
	PLANET.mix(["snowball", 18], ["rockball", 12], ["hebean", 3], ["geo-cyclic", 2], ["geo-tidal", 1]),
]
const TEMPERATE = PLANET.mix(["arid", 1], ["oceanic", 1], ["tectonic", 1])

function rollCount({ rng, size, crowded }: CountParams): number {
	const row = COUNT_LARGEST.findIndex((largest) => size <= largest)
	const count = COUNT_DICE[row]!
	return Math.max(0, DICE.roll({ rng, count, sides: 6 }) - COUNT_LESS[row]! - (crowded ? count : 0))
}

function _rollGiantMoonSize({ rng, parent }: MoonSizeParams): number {
	const roll = DICE.one(rng)
	if (roll <= 3) return DICE.one(rng)
	if (roll <= 5) return DICE.two(rng) - 2
	const size = DICE.two(rng) + 4
	if (size !== PLANET.SMALL_JOVIAN) return size
	if (parent.size === PLANET.SMALL_JOVIAN) return size - 1
	return parent.size === PLANET.LARGE_JOVIAN && DICE.two(rng) === 12 ? size + 1 : size
}

function _rollSize({ rng, parent }: MoonSizeParams): RolledSize {
	const roll = DICE.one(rng)
	if (roll <= 3) return { size: 0, twin: false }
	const giant = parent.kind === PLANET.JOVIAN
	const size = roll <= 5 ? rng.randint({ min: 0, max: 2 }) : giant ? _rollGiantMoonSize({ rng, parent }) : parent.size - 1 - DICE.one(rng)
	if (!giant && size === parent.size - 2) {
		const likeness = DICE.two(rng)
		if (likeness === 2) return { size: parent.size - 1, twin: true }
		if (likeness === 12) return { size: parent.size, twin: true }
	}
	return { size: size > parent.size ? 0 : Math.max(0, size), twin: false }
}

function isTwin({ parent, moon }: TwinParams): boolean {
	return moon.diameter > parent.diameter * MAX_SHARE
}

function _mirrored({ value, most }: MirrorParams): number {
	return value > most ? Math.fround(Math.fround(most * most) / value) : value
}

function roll(params: MoonParams): Moon {
	const { rng, parent, axis, luminosity, age } = params
	const { size: wished, twin } = _rollSize(params)
	const rolled = Math.min(params.largest, wished)
	const largest = Math.fround(parent.diameter * Math.fround(Math.fround(rng.random()) * (MAX_SHARE - MIN_SHARE) + MIN_SHARE))
	const wanted = PLANET.rollDiameter({ rng, size: rolled })
	const diameter = twin ? _mirrored({ value: wanted, most: parent.diameter }) : Math.min(largest, wanted)
	const size = PLANET.sizeWithin({ size: rolled, diameter })
	const { material, density } = PLANET.rollGround({ rng, size, axis, luminosity, age })
	const mass = PLANET.massOf({ density, diameter })
	return { size, diameter, mass: twin ? _mirrored({ value: mass, most: parent.mass }) : mass, material }
}

function rollType({ rng, parent, kind, size, diameter, zone, close, scorched }: MoonTypeParams): number {
	if (diameter < ROUND_KM) return ASTEROID
	if (!scorched && kind === PLANET.DWARF) {
		if (close && size >= 2) return size >= 4 ? GEO_TIDAL : HEBEAN
		if (parent.kind === PLANET.JOVIAN) return PLANET.pick({ rng, mix: JOVIAN_DWARFS[zone]! })
		if (parent.kind === PLANET.HELIAN) return PLANET.pick({ rng, mix: HELIAN_DWARFS[zone]! })
	}
	if (!scorched && kind === PLANET.TERRESTRIAL) {
		if (close && zone === ORBIT.EPISTELLAR) return ARID
		if (close || zone === ORBIT.OUTER) return PLANET.pick({ rng, mix: TEMPERATE })
	}
	return PLANET.rollType({ rng, zone, kind, scorched })
}

export const MOON = { MOST_PER_GIANT, MOST_PER_ROCKY, rollCount, isTwin, roll, rollType }
