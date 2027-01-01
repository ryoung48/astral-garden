import { ATMOSPHERE } from "@/model/atmosphere"
import type { Biosphere, EcologyParams, Habitat, LifeParams } from "@/model/biosphere/types"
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
const NOTES = [
	"Nothing lives here.",
	"The building blocks of life have formed, but nothing is alive yet.",
	"Single cells like bacteria live here.",
	"Larger, more complex cells live here.",
	"Cells have begun to live together as simple bodies.",
	"Small plants or animals live here.",
	"Large plants or animals live here.",
	"Plants, animals and the rest form rich webs of life.",
	"Some species live and work together in groups.",
	"Some species are close to thinking as people do.",
	"A species here thinks as people do.",
] as const
const STERILE = 0
const PREBIOTIC = 1
const NEAR_SAPIENCE = 9
const SAPIENCE = 10
const COMPLEX = 7
const SIMPLEST_LARGE = 6

const ECOLOGIES = ["none", "remnants", "engineered", "miscible", "hybrid", "immiscible", "homeworld"] as const
const NONE = 0
const REMNANTS = 1
const ENGINEERED = 2
const MISCIBLE = 3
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
const STRIPPED_CHANCE = 0.8
const REMNANT_CHANCE = 0.05
const ENGINEERED_CHANCE = 0.002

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

function _ecology({ rng, life, oxygen }: EcologyParams): number {
	if (!oxygen) return MISCIBLE + 2
	return MISCIBLE + rng.weighted(life < SIMPLEST_LARGE ? Float64Array.of(2, 1, 2) : Float64Array.of(1, 2, 2))
}

function roll(params: LifeParams): Biosphere {
	const { rng, air, thickness, hazards, age, scorched } = params
	const breathable = air === ATMOSPHERE.BREATHABLE
	const oxygen = breathable && thickness !== ATMOSPHERE.UNUSUAL
	let life = Math.max(
		STERILE,
		modifiers(params).reduce((sum, value) => sum + value, DICE.two(rng) - 2),
	)
	if (life > SAPIENCE) life = rng.randint({ min: 0, max: 8 })
	if (age < YOUNGEST) life = STERILE
	if (life === STERILE && hazards & (ATMOSPHERE.BIOLOGIC | ATMOSPHERE.LOW_OXYGEN | ATMOSPHERE.HIGH_OXYGEN)) life = PREBIOTIC
	const stripped = oxygen && life === STERILE && rng.random() <= STRIPPED_CHANCE
	const gentle = oxygen && thickness < ATMOSPHERE.VERY_DENSE
	if (life >= NEAR_SAPIENCE && !gentle) life = rng.randint({ min: 2, max: 8 })
	if (life >= SAPIENCE && rng.random() > 0.8) life = rng.randint({ min: 2, max: 8 })

	const settled = { life, air: stripped ? ATMOSPHERE.EXOTIC : air }
	if ((scorched || rng.random() < REMNANT_CHANCE) && life > STERILE) return { ...settled, ecology: REMNANTS }
	if (life < COMPLEX && rng.random() < ENGINEERED_CHANCE) return { ...settled, life: rng.randint({ min: 2, max: 8 }), ecology: ENGINEERED }
	return { ...settled, ecology: life > STERILE ? _ecology({ rng, life, oxygen }) : NONE }
}

export const BIOSPHERE = { TEMPERATE, STAGES, STERILE, SAPIENCE, ECOLOGIES, NONE, ENGINEERED, HOMEWORLD, FACTORS, NOTES, isTemperate, modifiers, chance, roll }
