import { ATMOSPHERE } from "@/model/atmosphere"
import type { Biosphere, EcologyParams, Habitat, LifeParams, Stage, TameParams } from "@/model/biosphere/types"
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
const STERILE = 0
const PREBIOTIC = 1
const SIMPLE = 2
const NEAR_SAPIENCE = 9
const SAPIENCE = 10
const COMPLEX = 7
const SOCIAL = 8
const LUCKIEST = 10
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

const scratch = new Int8Array(FACTORS.length)

function isTemperate(kelvin: number): boolean {
	return kelvin >= TEMPERATE.from && kelvin <= TEMPERATE.to
}

function _write({ air, thickness, hazards, liquid, kelvin, hottest, coldest, age }: Habitat, values: Int8Array): void {
	values[AIR] = air === ATMOSPHERE.BREATHABLE ? BREATHABLE_MODIFIER[thickness]! : AIR_MODIFIER[air]!
	values[OXYGEN] = hazards & ATMOSPHERE.LOW_OXYGEN ? -1 : 0
	values[HYDROSPHERE] = LIQUID_MODIFIER[liquid]!
	values[AGE] = AGE_MODIFIER[Math.floor(age)] ?? 0
	values[AVERAGE] = kelvin < CHILLING || kelvin > SWELTERING ? -4 : isTemperate(kelvin) ? 2 : 0
	values[COLDEST] = coldest < CHILLING ? -2 : 0
	values[HOTTEST] = hottest > SWELTERING ? -2 : 0
	values[BURIED] = kelvin <= FROZEN && liquid > 1 && liquid < MAKEUP.FULL ? 2 : 0
}

function modifiers(habitat: Habitat): Int8Array {
	const values = new Int8Array(FACTORS.length)
	_write(habitat, values)
	return values
}

function _total(habitat: Habitat): number {
	_write(habitat, scratch)
	let sum = 0
	for (let factor = 0; factor < scratch.length; factor++) sum += scratch[factor]!
	return sum
}

function chance(habitat: Habitat): number {
	if (habitat.age < YOUNGEST) return 0
	return DICE.odds(3 - _total(habitat))
}

function _ecology({ rng, life, oxygen }: EcologyParams): number {
	if (!oxygen) return MISCIBLE + 2
	return MISCIBLE + rng.weighted(life < SIMPLEST_LARGE ? Float64Array.of(2, 1, 2) : Float64Array.of(1, 2, 2))
}

function _isGentle({ air, thickness }: Habitat): boolean {
	return air === ATMOSPHERE.BREATHABLE && thickness < ATMOSPHERE.VERY_DENSE
}

function couldThink(habitat: Habitat): boolean {
	const total = _total(habitat)
	return _isGentle(habitat) && total >= SAPIENCE - LUCKIEST && total <= SAPIENCE
}

function awaken(habitat: Habitat): Stage {
	return { life: SAPIENCE, luck: SAPIENCE - _total(habitat) }
}

function tame({ rng, habitat }: TameParams): Stage {
	const total = _total(habitat)
	const luck = rng.randint({ min: Math.max(0, SIMPLE - total), max: Math.max(0, SOCIAL - total) })
	return { life: Math.min(SOCIAL, luck + total), luck }
}

function roll(params: LifeParams): Biosphere {
	const { rng, air, thickness, hazards, age, scorched } = params
	const breathable = air === ATMOSPHERE.BREATHABLE
	const oxygen = breathable && thickness !== ATMOSPHERE.UNUSUAL
	const luck = DICE.two(rng) - 2
	let life = Math.max(STERILE, luck + _total(params))
	if (life > SAPIENCE) life = rng.randint({ min: 0, max: 8 })
	if (age < YOUNGEST) life = STERILE
	if (life === STERILE && hazards & (ATMOSPHERE.BIOLOGIC | ATMOSPHERE.LOW_OXYGEN | ATMOSPHERE.HIGH_OXYGEN)) life = PREBIOTIC
	const stripped = oxygen && life === STERILE && rng.random() <= STRIPPED_CHANCE
	if (life >= NEAR_SAPIENCE && !_isGentle(params)) life = rng.randint({ min: 2, max: 8 })
	if (life >= SAPIENCE && rng.random() > 0.8) life = rng.randint({ min: 2, max: 8 })

	const settled = { life, luck, air: stripped ? ATMOSPHERE.EXOTIC : air }
	if ((scorched || rng.random() < REMNANT_CHANCE) && life > STERILE) return { ...settled, ecology: REMNANTS }
	if (life < COMPLEX && rng.random() < ENGINEERED_CHANCE) return { ...settled, life: rng.randint({ min: 2, max: 8 }), ecology: ENGINEERED }
	return { ...settled, ecology: life > STERILE ? _ecology({ rng, life, oxygen }) : NONE }
}

export const BIOSPHERE = {
	STAGES,
	STERILE,
	NEAR_SAPIENCE,
	SAPIENCE,
	ECOLOGIES,
	NONE,
	REMNANTS,
	ENGINEERED,
	MISCIBLE,
	HOMEWORLD,
	FACTORS,
	isTemperate,
	modifiers,
	chance,
	couldThink,
	awaken,
	tame,
	roll,
}
