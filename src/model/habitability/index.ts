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
const SMALL = 4
const LARGE = 9

function _air({ air, thickness }: AirParams): number {
	if (thickness === ATMOSPHERE.UNUSUAL || air === ATMOSPHERE.BREATHABLE) return CLEAN_MODIFIER[thickness]!
	return AIR_MODIFIER[air]!
}

function _hazards({ air, hazards }: Pick<Setting, "air" | "hazards">): Int8Array {
	const breathed = air === ATMOSPHERE.BREATHABLE ? hazards : 0
	return HAZARD_MODIFIER.map((points, hazard) => (breathed & (1 << hazard) ? points : 0))
}

function modifiers(setting: Setting): Int8Array {
	const { size, liquid, kelvin, hottest, coldest, gravity, facesStar, stress, surge, bombarded } = setting
	return Int8Array.of(
		size <= SMALL ? -1 : size >= LARGE ? 1 : 0,
		_air(setting),
		..._hazards(setting),
		LIQUID_MODIFIER[liquid]!,
		kelvin < CHILLING || kelvin > SWELTERING ? -4 : 0,
		coldest < CHILLING ? -2 : 0,
		hottest > SWELTERING ? -2 : 0,
		GRAVITY_MODIFIER[GRAVITY_MAX.findIndex((most) => gravity <= most)]!,
		facesStar ? -2 : 0,
		-Math.min(5, Math.floor(stress / 100)),
		-Math.min(2, Math.floor(surge / 5)),
		bombarded ? -2 : 0,
	)
}

function score(setting: Setting): number {
	return Math.max(
		0,
		modifiers(setting).reduce((sum, value) => sum + value, BASE),
	)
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
