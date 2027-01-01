import { PLANET } from "@/model/planet"
import type { RingParams, Rings } from "@/model/rings/types"
import { DICE } from "@/shared/dice"
import { RANDOM } from "@/shared/random"

const TIERS = ["none", "minor", "complex", "vast disk"] as const
const NONE = 0
const MINOR = 1
const COMPLEX = 2
const DISK = 3
const JOVIAN_ODDS = Float64Array.of(6, 2, 1, 0)
const PROTOSTAR_ODDS = Float64Array.of(0, 0, 0, 1)
const PLANET_ODDS = Float64Array.of(99, 1, 0, 0)
const NOTES = [
	"",
	"A thin, faint band of ice and dust.",
	"A broad, bright band of ice and rock, like Saturn's.",
	"The gas and dust the giant is still growing from. Any moons are forming inside it.",
]
const RADII_PER_DIAMETER = 2
const TINTS = ["gold", "sand", "blue-gray", "umber"] as const
const INNER = { min: 1.3, max: 1.7 }
const WIDTH = [
	{ min: 0, max: 0 },
	{ min: 0.15, max: 0.35 },
	{ min: 0.4, max: 0.7 },
	{ min: 1.1, max: 1.7 },
] as const
const OPACITY = [
	{ min: 0, max: 0 },
	{ min: 0.22, max: 0.35 },
	{ min: 0.35, max: 0.6 },
	{ min: 0.5, max: 0.75 },
] as const

function oddsOf({ kind, protostar }: Pick<RingParams, "kind" | "protostar">): Float64Array {
	if (kind !== PLANET.JOVIAN) return PLANET_ODDS
	return protostar ? PROTOSTAR_ODDS : JOVIAN_ODDS
}

function roll({ kind, protostar, mass, diameter }: RingParams): Rings | null {
	if (kind === PLANET.BELT || kind === PLANET.DWARF) return null
	const rng = RANDOM.create(RANDOM.seedToNumber(`rings:${PLANET.seedOf({ mass, diameter })}`))
	const tier = rng.weighted(oddsOf({ kind, protostar }))
	if (tier === NONE) return null
	const tint = rng.randint({ min: 0, max: TINTS.length - 1 })
	const inner = rng.uniform(INNER)
	const outer = inner + rng.uniform(WIDTH[tier]!)
	const opacity = rng.uniform(OPACITY[tier]!)
	return { tier, tint, inner, outer, reach: tier === DISK ? RADII_PER_DIAMETER * DICE.two(rng) : outer, opacity }
}

export const RINGS = { TIERS, MINOR, COMPLEX, DISK, NOTES, TINTS, oddsOf, roll }
