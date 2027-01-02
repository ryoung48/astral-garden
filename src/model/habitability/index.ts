import { ATMOSPHERE } from "@/model/atmosphere"
import type { AirParams, Setting } from "@/model/habitability/types"
import { TEXT } from "@/shared/text"

const BASE = 10
const FACTORS = [
	"Room to live",
	"Air",
	...ATMOSPHERE.HAZARDS.map(TEXT.capitalize),
	"Hydrosphere",
	"Average temperature",
	"Coldest season",
	"Hottest season",
	"Gravity",
	"Star-locked",
	"Quakes",
	"Tides",
	"Asteroid impacts",
	"Collision",
] as const
const LABELS = ["hostile", "barely habitable", "marginal", "habitable in places", "suitable", "garden world"] as const
const LABEL_ABOVE = Uint8Array.of(0, 2, 4, 6, 8)

const AIR_MODIFIER = Int8Array.of(-8, -8, 0, -8, -10, -12, -12)
const CLEAN_MODIFIER = Int8Array.of(0, -3, -1, 0, -1, -3, -12)
const HAZARD_MODIFIER = Int8Array.of(-3, -1, -3, -3, -2, -1, -2, -4)
const LIQUID_MODIFIER = Int8Array.of(-4, -2, -2, -2, 0, 0, 0, 0, 0, -1, -2, -2, 0, 0)
const CHILLING = 253
const SWELTERING = 323
const GRAVITY_MAX = Float64Array.of(0.2, 0.4, 0.7, 0.9, 1.1, 1.4, 2, Number.POSITIVE_INFINITY)
const GRAVITY_MODIFIER = Int8Array.of(-4, -2, -1, 1, 0, -1, -3, -6)
const COLLISION_MODIFIER = -10
const SMALL = 4
const LARGE = 9
const scratch = new Int8Array(FACTORS.length)

function _air({ air, thickness }: AirParams): number {
	if (thickness === ATMOSPHERE.UNUSUAL || air === ATMOSPHERE.BREATHABLE) return CLEAN_MODIFIER[thickness]!
	return AIR_MODIFIER[air]!
}

function _gravity(gravity: number): number {
	let row = 0
	while (gravity > GRAVITY_MAX[row]!) row++
	return GRAVITY_MODIFIER[row]!
}

function _write(setting: Setting, points: Int8Array): void {
	const { size, air, hazards, liquid, kelvin, hottest, coldest, gravity, facesStar, stress, surge, bombarded, colliding } = setting
	const breathed = air === ATMOSPHERE.BREATHABLE ? hazards : 0
	let at = 0
	points[at++] = size <= SMALL ? -1 : size >= LARGE ? 1 : 0
	points[at++] = _air(setting)
	for (let hazard = 0; hazard < HAZARD_MODIFIER.length; hazard++) points[at++] = breathed & (1 << hazard) ? HAZARD_MODIFIER[hazard]! : 0
	points[at++] = LIQUID_MODIFIER[liquid]!
	points[at++] = kelvin < CHILLING || kelvin > SWELTERING ? -4 : 0
	points[at++] = coldest < CHILLING ? -2 : 0
	points[at++] = hottest > SWELTERING ? -2 : 0
	points[at++] = _gravity(gravity)
	points[at++] = facesStar ? -2 : 0
	points[at++] = -Math.min(5, Math.floor(stress / 100))
	points[at++] = -Math.min(2, Math.floor(surge / 5))
	points[at++] = bombarded ? -2 : 0
	points[at++] = colliding ? COLLISION_MODIFIER : 0
}

function modifiers(setting: Setting): Int8Array {
	const points = new Int8Array(FACTORS.length)
	_write(setting, points)
	return points
}

function score(setting: Setting): number {
	_write(setting, scratch)
	let sum = BASE
	for (let factor = 0; factor < scratch.length; factor++) sum += scratch[factor]!
	return Math.max(0, sum)
}

function rank(points: number): number {
	return LABEL_ABOVE.reduce((found, above) => found + Number(points > above), 0)
}

function label(points: number): string {
	return LABELS[rank(points)]!
}

function isGarden(points: number): boolean {
	return points > LABEL_ABOVE.at(-1)!
}

export const HABITABILITY = { BASE, FACTORS, LABELS, modifiers, score, rank, label, isGarden }
