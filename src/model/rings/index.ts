import { PLANET } from "@/model/planet"
import type { RingParams, Rings } from "@/model/rings/types"
import { RANDOM } from "@/shared/random"

const TIERS = ["none", "minor", "complex"] as const
const NONE = 0
const MINOR = 1
const COMPLEX = 2
const JOVIAN_ODDS = Float64Array.of(6, 2, 1)
const PROTOSTAR_ODDS = Float64Array.of(0, 2, 1)
const PLANET_ODDS = Float64Array.of(99, 1, 0)
const NOTES = ["", "A thin, faint band of ice and dust.", "A broad, bright band of ice and rock, like Saturn's."]
const TINTS = ["gold", "sand", "blue-gray", "umber"] as const
const INNER = { min: 1.3, max: 1.7 }
const WIDTH = [
	{ min: 0, max: 0 },
	{ min: 0.15, max: 0.35 },
	{ min: 0.4, max: 0.7 },
] as const
const OPACITY = [
	{ min: 0, max: 0 },
	{ min: 0.22, max: 0.35 },
	{ min: 0.35, max: 0.6 },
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
	return { tier, tint, inner, outer: inner + rng.uniform(WIDTH[tier]!), opacity: rng.uniform(OPACITY[tier]!) }
}

export const RINGS = { TIERS, MINOR, COMPLEX, NOTES, TINTS, oddsOf, roll }
