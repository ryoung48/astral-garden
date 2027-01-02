import type { SurgeParams } from "@/model/tides/types"
import { DICE } from "@/shared/dice"

const LOCKED_ROLL = 12
const METERS_PER_KM = 1000

const DAY_FROM = [10, 18, 30, 72, 240] as const

const FREE = 0
const RESONANT = 1
const STAR = 2
const PLANET_LOCK = 3
const MOON = 4

function chance(pull: number): number {
	return DICE.odds(LOCKED_ROLL - pull)
}

function surge({ mass, diameter, raiserMass, distance }: SurgeParams): number {
	const radius = diameter / 2
	return (raiserMass / mass) * radius * (radius / distance) ** 3 * METERS_PER_KM
}

export const TIDES = { DAY_FROM, FREE, RESONANT, STAR, PLANET: PLANET_LOCK, MOON, chance, surge }
