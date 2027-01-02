import { PLANET } from "@/model/planet"
import type { ChunkParams, GrowParams, Growth, Stage } from "@/model/youth/types"

const MILLION_YEARS = 1000
const FORMING_AGE = 0.002
const ROUNDING = 0.001
const PROTOSTAR_STRETCH = 2
const PRIMORDIAL_STRETCH = 1
const CHUNK_STRETCH = 2
const NEIGHBOR_STRETCH = 3

function isYoung({ protostar, primordial }: Omit<Stage, "age">): boolean {
	return protostar || primordial
}

function _size(age: number): number {
	return Math.floor(age * MILLION_YEARS + ROUNDING)
}

function isForming({ age, protostar }: Omit<Stage, "primordial">): boolean {
	return protostar && _size(age) < _size(FORMING_AGE)
}

function stretch({ protostar, primordial }: Omit<Stage, "age">): number {
	return protostar ? PROTOSTAR_STRETCH : primordial ? PRIMORDIAL_STRETCH : 0
}

function largest(sun: Stage): number {
	return isYoung(sun) ? _size(sun.age) : Number.POSITIVE_INFINITY
}

function grow({ sun, kind, size }: GrowParams): Growth {
	const asRolled = { kind, size, chunks: 0 }
	if (kind === PLANET.BELT) return asRolled
	if (isForming(sun)) {
		if (kind !== PLANET.JOVIAN || size === PLANET.SMALL_JOVIAN) return { kind: PLANET.BELT, size: PLANET.NO_SIZE, chunks: 0 }
		return size === PLANET.LARGE_JOVIAN ? asRolled : { ...asRolled, size: PLANET.SMALL_JOVIAN }
	}
	const cap = largest(sun)
	if (kind === PLANET.JOVIAN || size <= cap) return asRolled
	return { kind: PLANET.kindOf(cap), size: cap, chunks: size - cap }
}

function chunkSize({ sun, die }: ChunkParams): number {
	return largest(sun) - (sun.protostar ? die - 1 : die)
}

export const YOUTH = { FORMING_AGE, CHUNK_STRETCH, NEIGHBOR_STRETCH, isYoung, isForming, stretch, largest, grow, chunkSize }
