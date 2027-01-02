import { ATMOSPHERE } from "@/model/atmosphere"
import { MAKEUP } from "@/model/climate/makeup"
import type {
	DangerParams,
	Dangers,
	GasParams,
	HazardParams,
	HoldParams,
	LimitParams,
	RareParams,
	Recipe,
	TolerableParams,
	UnfrozenParams,
	VapourParams,
} from "@/model/gases/types"
import { PLANET } from "@/model/planet"
import { BELTS } from "@/model/system/belts"
import { RANDOM } from "@/shared/random"

const NAMES = [
	"hydrogen",
	"helium",
	"methane",
	"ammonia",
	"water vapor",
	"neon",
	"nitrogen",
	"carbon monoxide",
	"oxygen",
	"hydrogen sulfide",
	"hydrogen chloride",
	"argon",
	"carbon dioxide",
	"silicon monoxide",
	"sulfur dioxide",
	"chlorine",
	"hydrogen cyanide",
	"hydrogen fluoride",
	"sulfuric acid",
	"ethane",
	"sodium vapor",
] as const
const FORMULAS = [
	"H₂",
	"He",
	"CH₄",
	"NH₃",
	"H₂O",
	"Ne",
	"N₂",
	"CO",
	"O₂",
	"H₂S",
	"HCl",
	"Ar",
	"CO₂",
	"SiO",
	"SO₂",
	"Cl₂",
	"HCN",
	"HF",
	"H₂SO₄",
	"C₂H₆",
	"Na",
] as const
const HYDROGEN = 0
const HELIUM = 1
const METHANE = 2
const AMMONIA = 3
const STEAM = 4
const NEON = 5
const NITROGEN = 6
const MONOXIDE = 7
const OXYGEN = 8
const SULFIDE = 9
const CHLORIDE = 10
const ARGON = 11
const DIOXIDE = 12
const SILICON = 13
const SULFUR = 14
const CHLORINE = 15
const CYANIDE = 16
const FLUORIDE = 17
const ACID = 18
const ETHANE = 19
const SODIUM = 20
const COUNT = NAMES.length

const MOLAR = Float64Array.of(2, 4, 16, 17, 18, 20, 28, 28, 32, 34, 36.5, 40, 44, 44, 64, 71, 27, 20, 98, 30, 23)
const BOILS = Float64Array.of(
	20.3,
	4.2,
	111.7,
	239.8,
	373.2,
	27.1,
	77.4,
	81.6,
	90.2,
	212.9,
	188.1,
	87.3,
	194.7,
	2150,
	263.1,
	239.1,
	298.8,
	292.7,
	624,
	184.6,
	1156,
)
const STEEPNESS = Float64Array.of(10.5, 10.5, 10.5, 11.7, 13, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 11.2, 10.5, 10.5, 10.5, 16.3, 10.5, 10.5)

const EARTH_ESCAPE = 11.19
const THERMAL_SPEED = 0.158
const UPPER_AIR = 2
const HOLDING_RATIO = 6
const HOLDING_SHARPNESS = 3
const HUMIDITY = 0.6
const WETTEST = 0.9
const YOUNG_AGE = 0.1
const SWELTERING = 350
const MAGMA = 1000
const CHILLY = 200
const MODEST_LIFE = 2
const OXYGEN_BAR = { min: 0.1, max: 0.3, low: 0.07, high: 0.5 }
const MOST_OXYGEN = 0.35
const MOST_TOXIC_BAR = 0.005
const SAFE_SHARE = 0.5
const TOXIC_BAR = new Float64Array(COUNT).fill(Number.POSITIVE_INFINITY)
TOXIC_BAR[AMMONIA] = 0.0003
TOXIC_BAR[MONOXIDE] = 0.0012
TOXIC_BAR[SULFIDE] = 0.0001
TOXIC_BAR[CHLORIDE] = 0.00005
TOXIC_BAR[DIOXIDE] = 0.04
TOXIC_BAR[SULFUR] = 0.0001
TOXIC_BAR[CHLORINE] = 0.00001
TOXIC_BAR[CYANIDE] = 0.00005
TOXIC_BAR[FLUORIDE] = 0.00003
TOXIC_BAR[ACID] = 0.0000037
const FLAMMABLE_SHARE = new Float64Array(COUNT).fill(Number.POSITIVE_INFINITY)
FLAMMABLE_SHARE[HYDROGEN] = 0.04
FLAMMABLE_SHARE[METHANE] = 0.05
FLAMMABLE_SHARE[AMMONIA] = 0.15
FLAMMABLE_SHARE[MONOXIDE] = 0.125
FLAMMABLE_SHARE[SULFIDE] = 0.04
FLAMMABLE_SHARE[CYANIDE] = 0.056
FLAMMABLE_SHARE[ETHANE] = 0.03
const BURNING_OXYGEN = 0.05
const CARBON_DIOXIDE_LEFT = 0.3
const ETHANE_PER_METHANE = 0.1
const TELLURIC = PLANET.type("telluric")
const SEA_GAS = new Map<number, number>([
	[MAKEUP.AMMONIA, AMMONIA],
	[MAKEUP.METHANE, METHANE],
])

const scratch = new Float64Array(COUNT)

function _escapeSpeed({ mass, diameter }: Pick<GasParams, "mass" | "diameter">): number {
	return EARTH_ESCAPE * Math.sqrt(mass / (diameter / PLANET.EARTH_KM))
}

function _held({ gas, warmth, escapeSpeed }: HoldParams): number {
	const ratio = escapeSpeed / (THERMAL_SPEED * Math.sqrt((UPPER_AIR * warmth) / MOLAR[gas]!))
	return 1 / (1 + Math.exp((HOLDING_RATIO - ratio) * HOLDING_SHARPNESS))
}

function _vapour({ gas, kelvin }: VapourParams): number {
	return Math.exp(STEEPNESS[gas]! * (1 - BOILS[gas]! / kelvin))
}

function _limited({ weights, limits }: LimitParams): Float64Array {
	const shares = new Float64Array(COUNT)
	const full = new Uint8Array(COUNT)
	let room = 1
	for (let pass = 0; pass < COUNT; pass++) {
		const total = weights.reduce((sum, weight, gas) => sum + (full[gas] ? 0 : weight), 0)
		if (total === 0) break
		let changed = false
		for (let gas = 0; gas < COUNT; gas++) {
			if (full[gas]) continue
			shares[gas] = (weights[gas]! / total) * room
			if (shares[gas]! > limits[gas]!) changed = true
		}
		if (!changed) break
		for (let gas = 0; gas < COUNT; gas++) {
			if (full[gas] || shares[gas]! <= limits[gas]!) continue
			shares[gas] = limits[gas]!
			full[gas] = 1
			room -= limits[gas]!
		}
	}
	const sum = shares.reduce((total, share) => total + share, 0)
	return shares.map((share) => share / sum)
}

function _envelope({ air, thickness, warmth }: GasParams, vary: (weight: number) => number): Float64Array {
	const weights = scratch.fill(0)
	const helium = air === ATMOSPHERE.GAS && thickness === ATMOSPHERE.HELIUM
	weights[HYDROGEN] = helium ? vary(0.15) : 1
	weights[HELIUM] = helium ? 1 : vary(0.14)
	weights[METHANE] = warmth < SWELTERING * 2 ? vary(0.006) : 0
	weights[MONOXIDE] = warmth < SWELTERING * 2 ? 0 : vary(0.004)
	weights[STEAM] = warmth < BELTS.SNOW_KELVIN ? 0 : vary(0.003)
	weights[AMMONIA] = warmth < SWELTERING ? vary(0.0005) : 0
	weights[NEON] = vary(0.0002)
	return weights
}

function _outgassed(world: GasParams, vary: (weight: number) => number): Float64Array {
	const { air, type, material, pressure, greenhouse, chemistry, liquid, water, kelvin, life, age } = world
	const weights = scratch.fill(0)
	const harsh = air === ATMOSPHERE.CORROSIVE || air === ATMOSPHERE.INSIDIOUS
	const blanket = greenhouse / (Math.sqrt(pressure) / 2)
	const washed = chemistry === MAKEUP.WATER && liquid <= MAKEUP.DEEP ? 1 - 0.8 * water : 1
	const choked = type === TELLURIC || (harsh && kelvin > SWELTERING)
	weights[NITROGEN] = vary(choked ? 0.04 : 1)
	weights[DIOXIDE] = vary(choked ? 1 : air === ATMOSPHERE.TRACE ? 4 : 0.25 * blanket * blanket * washed)
	weights[ARGON] = vary(choked ? 0.001 : 0.015)
	weights[OXYGEN] = vary(0.002)
	weights[NEON] = vary(0.0005)
	weights[HYDROGEN] = vary(age < YOUNG_AGE ? 2 : 0.05)
	weights[HELIUM] = vary(age < YOUNG_AGE ? 0.3 : 0.02)
	weights[MONOXIDE] = vary(kelvin < 150 || kelvin > MAGMA ? 0.02 : 0.002)
	weights[METHANE] = kelvin < MAGMA ? vary(kelvin < CHILLY || life >= MODEST_LIFE ? 0.03 : 0.0005) : 0
	weights[AMMONIA] = kelvin < SWELTERING && harsh ? vary(0.1) : 0
	weights[SULFUR] = vary(harsh ? 0.03 : 0.001)
	weights[CHLORIDE] = vary(harsh ? 0.01 : 0.0001)
	if (chemistry === MAKEUP.SULFUR) {
		weights[SULFUR]! += vary(0.08)
		weights[SULFIDE]! += vary(0.05)
	}
	if (chemistry === MAKEUP.CHLORINE) {
		weights[CHLORINE]! += vary(0.12)
		weights[CHLORIDE]! += vary(0.04)
	}
	if (material === PLANET.CARBON) {
		weights[DIOXIDE]! *= CARBON_DIOXIDE_LEFT
		weights[METHANE]! += kelvin < MAGMA ? vary(0.3) : 0
		weights[MONOXIDE]! += vary(0.1)
	}
	if (liquid === MAKEUP.MOLTEN) {
		weights[STEAM] = vary(air === ATMOSPHERE.TRACE ? 0.02 : 0.5)
		weights[SULFUR]! += vary(0.2)
		weights[SILICON] = vary(0.3)
	}
	return weights
}

function _addRare({ world, weights, vary }: RareParams): void {
	const { air, type, material, liquid, kelvin } = world
	const insidious = air === ATMOSPHERE.INSIDIOUS
	const smothered = type === TELLURIC || insidious || air === ATMOSPHERE.CORROSIVE
	weights[CYANIDE] = vary(material === PLANET.CARBON ? 0.01 : insidious ? 0.002 : 0) * Number(kelvin < MAGMA)
	weights[FLUORIDE] = vary(insidious ? 0.004 : 0)
	weights[ACID] = vary(smothered && kelvin > SWELTERING && kelvin < MAGMA ? 0.000005 : 0)
	weights[ETHANE] = weights[METHANE]! * vary(ETHANE_PER_METHANE) * Number(kelvin < CHILLY)
	weights[SODIUM] = vary(liquid === MAKEUP.MOLTEN ? 0.8 : 0)
}

function _sea({ chemistry, liquid, water, oddity, pressure, kelvin }: GasParams): { gas: number; share: number } {
	const gas = SEA_GAS.get(chemistry) ?? STEAM
	if (oddity === ATMOSPHERE.STEAM) return { gas: STEAM, share: 0.7 }
	if (water === 0 || liquid > MAKEUP.DEEP) return { gas, share: 0 }
	return { gas, share: Math.min(WETTEST, (HUMIDITY * Math.sqrt(water) * _vapour({ gas, kelvin })) / pressure) }
}

function _oxygen({ hazards, pressure }: GasParams, roll: () => number): number {
	const bar =
		hazards & ATMOSPHERE.LOW_OXYGEN
			? OXYGEN_BAR.low
			: hazards & ATMOSPHERE.HIGH_OXYGEN
				? OXYGEN_BAR.high
				: OXYGEN_BAR.min + (OXYGEN_BAR.max - OXYGEN_BAR.min) * roll()
	return Math.min(MOST_OXYGEN, bar / pressure)
}

function _tolerated({ gas, hazards }: TolerableParams): number {
	const tainted = (gas === MONOXIDE && hazards & ATMOSPHERE.GAS_MIX) || (gas === SULFUR && hazards & ATMOSPHERE.SULPHUR)
	return tainted ? MOST_TOXIC_BAR : Math.min(MOST_TOXIC_BAR, TOXIC_BAR[gas]! * SAFE_SHARE)
}

function _recipe(world: GasParams): Recipe {
	const { air, diameter, mass, hazards, warmth } = world
	const rng = RANDOM.create(PLANET.seedOf({ mass, diameter }))
	const vary = (weight: number) => weight * Math.exp(rng.uniform({ min: -0.7, max: 0.7 }))
	if (air === ATMOSPHERE.GAS) return { weights: _envelope(world, vary), oxygen: 0 }
	const weights = _outgassed(world, vary)
	const oxygen = air === ATMOSPHERE.BREATHABLE ? _oxygen(world, () => rng.random()) : 0
	if (hazards & ATMOSPHERE.GAS_MIX) weights[MONOXIDE]! += vary(0.01)
	if (hazards & ATMOSPHERE.SULPHUR) weights[SULFUR]! += vary(0.02)
	if (air !== ATMOSPHERE.BREATHABLE) _addRare({ world, weights, vary })
	const escapeSpeed = _escapeSpeed({ diameter, mass })
	for (let gas = 0; gas < COUNT; gas++) weights[gas]! *= _held({ gas, warmth, escapeSpeed })
	return { weights, oxygen }
}

// The next call to partials or mix overwrites this answer: a new array each time slows a survey across many workers.
function partials(world: GasParams): Float64Array {
	const { weights, oxygen } = _recipe(world)
	let total = 0
	for (let gas = 0; gas < COUNT; gas++) total += weights[gas]!
	for (let gas = 0; gas < COUNT; gas++) weights[gas] = (weights[gas]! / total) * (1 - oxygen) * world.pressure
	weights[OXYGEN]! += oxygen * world.pressure
	return weights
}

function unfrozen({ bars, kelvin }: UnfrozenParams): number {
	return bars.reduce((sum, bar, gas) => sum + Math.min(bar, _vapour({ gas, kelvin })), 0)
}

function mix(world: GasParams): Float64Array {
	const { air, hazards, pressure, kelvin } = world
	if (air === ATMOSPHERE.VACUUM) return new Float64Array(COUNT)
	const { weights, oxygen } = _recipe(world)
	const limits = new Float64Array(COUNT).fill(1)
	if (air === ATMOSPHERE.GAS) return _limited({ weights, limits })

	const sea = _sea(world)
	const breathable = air === ATMOSPHERE.BREATHABLE
	for (let gas = 0; gas < COUNT; gas++) limits[gas] = Math.min(1, _vapour({ gas, kelvin }) / pressure)
	if (breathable) {
		for (const gas of [AMMONIA, DIOXIDE, MONOXIDE, SULFUR, SULFIDE, CHLORIDE, CHLORINE]) {
			limits[gas] = Math.min(limits[gas]!, _tolerated({ gas, hazards }) / pressure)
		}
		for (const gas of [HYDROGEN, METHANE, OXYGEN]) weights[gas] = 0
	}
	weights[sea.gas] = sea.share > 0 ? 0 : weights[sea.gas]!
	const rest = _limited({ weights, limits })
	const safe = breathable && sea.gas !== STEAM ? _tolerated({ gas: sea.gas, hazards }) / pressure : WETTEST - oxygen
	const wet = Math.min(sea.share, safe)
	const shares = rest.map((share) => share * (1 - oxygen - wet))
	shares[OXYGEN]! += oxygen
	shares[sea.gas]! += wet
	return shares
}

function dangers({ shares, air, pressure }: DangerParams): Dangers {
	if (air <= ATMOSPHERE.TRACE || air === ATMOSPHERE.GAS) return { toxic: [], flammable: [] }
	const present = ranked(shares)
	const burns = shares[OXYGEN]! >= BURNING_OXYGEN
	return {
		toxic: present.filter((gas) => shares[gas]! * pressure >= TOXIC_BAR[gas]!),
		flammable: present.filter((gas) => burns && shares[gas]! >= FLAMMABLE_SHARE[gas]!),
	}
}

function hazardsIn({ air, hazards, toxic, flammable }: HazardParams): number {
	const unnamed = hazards & ATMOSPHERE.SULPHUR ? toxic.filter((gas) => gas !== SULFUR && gas !== SULFIDE) : toxic
	const poisons = air === ATMOSPHERE.EXOTIC ? 0 : unnamed.length
	return poisons + flammable.length > 0 ? hazards | ATMOSPHERE.GAS_MIX : hazards
}

function ranked(shares: Float64Array): number[] {
	return Array.from(shares, (_, gas) => gas)
		.filter((gas) => shares[gas]! > 0)
		.sort((a, b) => shares[b]! - shares[a]!)
}

export const GASES = { NAMES, FORMULAS, OXYGEN, STEAM, partials, unfrozen, mix, ranked, dangers, hazardsIn }
