import type { BonusParams, FavorsParams, GainParams, ReviewParams } from "@/model/economy/specialties/types"
import type { Economy } from "@/model/economy/types"
import { WARES } from "@/model/economy/wares"

const { COUNT, ENERGY, MINERALS, FOOD, RESEARCH, GOODS, ALLOYS } = WARES
const NONE = -1
const MIXED = COUNT
const LABELS = [...WARES.LABELS.map((ware, index) => (index === RESEARCH ? "research" : ware)), "mixed industry"]
const NEEDED = Uint8Array.of(FOOD, ENERGY, MINERALS, GOODS, ALLOYS)
const scratch = new Float64Array(COUNT)

function bonus({ rules, specialty }: BonusParams): number {
	if (specialty === NONE) return 1
	if (specialty === MIXED) return rules.mixedSpecialty
	if (specialty === GOODS || specialty === ALLOYS) return rules.industrySpecialty
	return specialty === RESEARCH ? rules.researchSpecialty : rules.rawSpecialty
}

function favors({ specialty, ware }: FavorsParams): boolean {
	if (specialty === MIXED) return ware >= GOODS
	return specialty === ware || (specialty === RESEARCH && ware > RESEARCH && ware < GOODS)
}

function _gain({ economy, colony, specialty }: GainParams): number {
	const { ceiling, output, rules } = economy
	return ceiling[colony * COUNT + specialty]! * output[colony]! * (bonus({ rules, specialty }) - 1)
}

function _slack({ made, need, capacity, rules }: Economy, nation: number): void {
	const at = nation * COUNT
	const of = (ware: number, capacity: number, wanted: number) => {
		scratch[ware] = wanted > 0 ? capacity / wanted : Number.POSITIVE_INFINITY
	}
	scratch.fill(Number.POSITIVE_INFINITY)
	of(ENERGY, made[at + ENERGY]!, need[at + ENERGY]!)
	of(FOOD, made[at + FOOD]!, need[at + FOOD]!)
	of(GOODS, capacity[at + GOODS]!, need[at + GOODS]!)
	of(ALLOYS, capacity[at + ALLOYS]!, need[at + ALLOYS]!)
	of(MINERALS, made[at + MINERALS]!, need[at + GOODS]! * rules.mineralsPerGoods + need[at + ALLOYS]! * rules.mineralsPerAlloy)
}

function _tightest(margin: number): number {
	let tightest = NONE
	let least = margin
	for (const ware of NEEDED) {
		if (scratch[ware]! >= least) continue
		least = scratch[ware]!
		tightest = ware
	}
	return tightest
}

function _best({ economy, nation }: ReviewParams, ware: number): number {
	const { home, next, specialty, rules } = economy
	let best = NONE
	let most = 0
	for (let colony = next[home[nation]!]!; colony !== NONE; colony = next[colony]!) {
		const held = specialty[colony]!
		if (held === ware || (held !== NONE && scratch[held]! < rules.margin)) continue
		const gain = _gain({ economy, colony, specialty: ware })
		if (gain <= most) continue
		most = gain
		best = colony
	}
	return best
}

function _idle({ economy, nation }: ReviewParams): number {
	const { home, next, specialty, people } = economy
	let best = NONE
	for (let colony = next[home[nation]!]!; colony !== NONE; colony = next[colony]!) {
		if (specialty[colony] === NONE && (best === NONE || people[colony]! > people[best]!)) best = colony
	}
	return best
}

function _isForging({ economy: { made, capacity }, nation }: ReviewParams): boolean {
	return made[nation * COUNT + ALLOYS]! >= capacity[nation * COUNT + ALLOYS]!
}

function review({ economy, nation }: ReviewParams): void {
	const { specialty, rules } = economy
	_slack(economy, nation)
	const tightest = _tightest(rules.margin)
	if (tightest !== NONE) {
		const colony = _best({ economy, nation }, tightest)
		if (colony !== NONE) specialty[colony] = tightest
		return
	}
	const idle = _idle({ economy, nation })
	if (idle !== NONE) specialty[idle] = _isForging({ economy, nation }) ? ALLOYS : RESEARCH
}

export const SPECIALTIES = { LABELS, NONE, MIXED, bonus, favors, review }
