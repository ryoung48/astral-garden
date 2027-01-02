import { ATMOSPHERE } from "@/model/atmosphere"
import type { Habitat } from "@/model/biosphere/types"
import { MAKEUP } from "@/model/climate/makeup"
import { DICE } from "@/shared/dice"

const STAGES = [
	"sterile",
	"prebiotic chemistry",
	"simple microbes",
	"complex microbes",
	"multicellular beginnings",
	"small visible life",
	"large visible life",
	"complex ecosystems",
	"social species",
	"near sapience",
	"sapience",
] as const
const SAPIENCE = 10

const ECOLOGIES = ["none", "remnants", "engineered", "miscible", "hybrid", "immiscible", "homeworld"] as const
const NONE = 0
const ENGINEERED = 2
const HOMEWORLD = 6

const FACTORS = ["Air", "Oxygen", "Hydrosphere", "System age", "Average temperature", "Coldest season", "Hottest season", "Buried oceans"] as const
const AIR = 0
const OXYGEN = 1
const HYDROSPHERE = 2
const AGE = 3
const AVERAGE = 4
const COLDEST = 5
const HOTTEST = 6
const BURIED = 7

const AIR_MODIFIER = Int8Array.of(-6, -4, 0, -3, -5, -6, -5)
const BREATHABLE_MODIFIER = Int8Array.of(0, -3, -2, 0, 2, 2, -5)
const LIQUID_MODIFIER = Int8Array.of(-4, -2, -2, -2, 0, 0, 1, 1, 1, 2, 2, 2, 0, -4)
const AGE_MODIFIER = Int8Array.of(-10, -8, -4, -2)
const CHILLING = 253
const SWELTERING = 323
const TEMPERATE = { from: 279, to: 303 }
const FROZEN = 223
const YOUNGEST = 0.1

function isTemperate(kelvin: number): boolean {
	return kelvin >= TEMPERATE.from && kelvin <= TEMPERATE.to
}

function modifiers({ air, thickness, hazards, liquid, kelvin, hottest, coldest, age }: Habitat): Int8Array {
	const values = new Int8Array(FACTORS.length)
	values[AIR] = air === ATMOSPHERE.BREATHABLE ? BREATHABLE_MODIFIER[thickness]! : AIR_MODIFIER[air]!
	values[OXYGEN] = hazards & ATMOSPHERE.LOW_OXYGEN ? -1 : 0
	values[HYDROSPHERE] = LIQUID_MODIFIER[liquid]!
	values[AGE] = AGE_MODIFIER[Math.floor(age)] ?? 0
	values[AVERAGE] = kelvin < CHILLING || kelvin > SWELTERING ? -4 : isTemperate(kelvin) ? 2 : 0
	values[COLDEST] = coldest < CHILLING ? -2 : 0
	values[HOTTEST] = hottest > SWELTERING ? -2 : 0
	values[BURIED] = kelvin <= FROZEN && liquid > 1 && liquid < MAKEUP.FULL ? 2 : 0
	return values
}

function chance(habitat: Habitat): number {
	if (habitat.age < YOUNGEST) return 0
	return DICE.odds(3 - modifiers(habitat).reduce((sum, value) => sum + value, 0))
}

export const BIOSPHERE = {
	AIR_MODIFIER,
	BREATHABLE_MODIFIER,
	LIQUID_MODIFIER,
	STAGES,
	SAPIENCE,
	ECOLOGIES,
	NONE,
	ENGINEERED,
	HOMEWORLD,
	FACTORS,
	modifiers,
	chance,
}
