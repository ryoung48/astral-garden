import { ORBIT } from "@/model/orbit"
import { STAR } from "@/model/star"
import { SPECTRUM } from "@/model/star/spectrum"
import { REGIONS } from "@/model/system/regions"
import type {
	Anomalies,
	AnomaliesParams,
	AssignParams,
	Baseline,
	BaselineParams,
	LayoutParams,
	PlaceParams,
	Range,
	ReorderParams,
	Slots,
	WalkParams,
} from "@/model/system/slots/types"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"

const ROCKY = 0
const EMPTY = 1
const GIANT = 2
const BELT = 3

const ORDINARY = 0
const RANDOM_ORBIT = 1
const ECCENTRIC = 2
const INCLINED = 3
const RETROGRADE = 4
const TROJAN = 5

const LUMINOSITY_MODIFIER = Int8Array.of(3, 3, 3, 2, 1, 0, -1, 0, 0, 0)
const CROWD_STEPS = Uint8Array.of(6, 10, 13, 16, 18, 21)
const SPREAD_ATTEMPTS = 6
const SPREAD_SHRINK = 0.7
const ORBIT_ATTEMPTS = 12
const NONE = -1

function _anomalyType(roll: number): number {
	if (roll <= 7) return RANDOM_ORBIT
	if (roll === 8) return ECCENTRIC
	if (roll === 9) return INCLINED
	return roll <= 11 ? RETROGRADE : TROJAN
}

function rollAnomalies({ rng, regions, paired }: AnomaliesParams): Anomalies {
	const region: number[] = []
	const type: number[] = []
	const count = regions === 0 ? 0 : DICE.two(rng) - 9
	for (let i = 0; i < count; i++) {
		const anomaly = _anomalyType(DICE.two(rng))
		if (paired && anomaly !== RANDOM_ORBIT && anomaly !== TROJAN) continue
		type.push(anomaly)
		region.push(rng.randint({ min: 0, max: regions - 1 }))
	}
	return { region: Uint8Array.from(region), type: Uint8Array.from(type) }
}

function _rollEmpty({ rng, worlds }: { rng: Rng; worlds: number }): number {
	return worlds <= 1 ? 0 : Math.max(0, DICE.two(rng) - 9)
}

function _baselineIndex({ rng, stars, regions, region, total }: BaselineParams): number {
	const host = regions.host[region]!
	let modifier = CROWD_STEPS.filter((step) => total >= step).length - 4 - (stars.count - 1) + LUMINOSITY_MODIFIER[stars.luminosityClass[host]!]!
	if (stars.parent.subarray(0, stars.count).some((parent, star) => parent === host && stars.role[star] === STAR.EPISTELLAR)) modifier -= 2
	if (SPECTRUM.isRemnant(stars.spectral[host]!)) modifier -= 2
	return DICE.two(rng) + modifier
}

function _baselineNumber({ rng, regions, region, total, range, index }: BaselineParams & { index: number }): number {
	const habitable = ORBIT.numberOf(ORBIT.habitableAxis(regions.luminosity[region]!))
	if (index >= 1 && index <= total) return habitable + (DICE.two(rng) - 7) / (habitable >= 1 ? 10 : 100)
	if (index < 1) {
		return range.min >= 1 ? habitable - index + total + (DICE.two(rng) - 2) / 10 : range.min - index / 10 + (DICE.two(rng) - 2) / 100
	}
	const outside = habitable - index + total
	const number = outside >= 1 ? outside + (DICE.two(rng) - 7) / 5 : habitable + (total - index) / 10 + (DICE.two(rng) - 7) / 50
	return number < 0 ? Math.max(habitable - 0.1, range.min + total / 100) : number
}

function _fit({ rng, number, range }: { rng: Rng; number: number; range: Range }): number {
	if (number >= range.min && number <= range.max) return number
	const inset = Math.abs(DICE.two(rng) - 7) / 10
	return number < range.min ? Math.min(range.max, range.min + inset) : Math.max(range.min, range.max - inset)
}

function _walkOnce({ rng, slots, zones, first, steps, start, spread: initial, direction, limit }: WalkParams): boolean {
	let spread = initial
	let number = start
	for (let slot = first; slot < first + steps; slot++) {
		number += direction * (spread + ((DICE.two(rng) - 7) / 10) * spread)
		for (let zone = 0; zone < zones.from.length; zone++) {
			if (number <= zones.from[zone]! || number >= zones.to[zone]!) continue
			number = direction > 0 ? zones.to[zone]! : zones.from[zone]!
			spread += zones.to[zone]! - zones.from[zone]!
		}
		if (direction * (number - limit) > ORBIT.ROUNDING) return false
		slots.number[slot] = number
		slots.spread[slot] = spread
	}
	return true
}

function _walk(params: WalkParams): void {
	const { slots, first, steps, start, direction, limit } = params
	if (steps <= 0) return
	for (let attempt = 0; attempt < SPREAD_ATTEMPTS; attempt++) {
		if (_walkOnce({ ...params, spread: params.spread * SPREAD_SHRINK ** attempt })) return
	}
	const even = Math.abs(limit - start) / (steps + 1)
	for (let step = 0; step < steps; step++) {
		slots.number[first + step] = start + direction * even * (step + 1)
		slots.spread[first + step] = even
	}
}

function _layOut({ rng, slots, zones, range, total, baseline }: LayoutParams): void {
	const { index, number } = baseline
	const shared = { rng, slots, zones }
	if (index < 1) {
		_walk({ ...shared, first: 0, steps: total, start: number, spread: (range.max - number) / (total + 1), direction: 1, limit: range.max })
		return
	}
	if (index > total) {
		_walk({ ...shared, first: 0, steps: total, start: range.min, spread: (number - range.min) / (total + 1), direction: 1, limit: number })
		return
	}
	const inward = (number - range.min) / index
	const outward = Math.min(inward, (range.max - number) / Math.max(1, total - index))
	_walk({ ...shared, first: 0, steps: index - 1, start: number, spread: inward, direction: -1, limit: range.min })
	slots.number[index - 1] = number
	slots.spread[index - 1] = inward
	_walk({ ...shared, first: index, steps: total - index, start: number, spread: outward, direction: 1, limit: range.max })
}

function _randomNumber({ rng, range }: { rng: Rng; range: Range }): number {
	for (let attempt = 0; attempt < ORBIT_ATTEMPTS; attempt++) {
		const number = DICE.two(rng) - 2 + rng.randint({ min: 0, max: 10 }) / 10
		if (number >= range.min && number <= range.max) return number
	}
	return Math.min(range.max, Math.max(range.min, 10))
}

function _nearestSpread({ slots, ordinary, number }: { slots: Slots; ordinary: number; number: number }): number {
	let nearest = 0
	for (let slot = 1; slot < ordinary; slot++) if (Math.abs(slots.number[slot]! - number) < Math.abs(slots.number[nearest]! - number)) nearest = slot
	return ordinary === 0 ? 0 : slots.spread[nearest]!
}

function _assign({ rng, slots, ordinary, kind, count, skip, home }: AssignParams): void {
	const open: number[] = []
	for (let slot = 0; slot < ordinary; slot++) {
		if (slot !== home && slots.kind[slot] === ROCKY && (kind !== EMPTY || (slot !== skip && slots.trojans[slot] === 0))) open.push(slot)
	}
	for (let given = 0; given < count && open.length > 0; given++) {
		const [slot] = open.splice(rng.randint({ min: 0, max: open.length - 1 }), 1)
		slots.kind[slot!] = kind
	}
}

function _reorder<T extends Float64Array | Uint8Array>({ from, to, order }: ReorderParams<T>): T {
	for (let at = 0; at < order.length; at++) to[at] = from[order[at]!]!
	return to
}

function _sorted(slots: Slots): Slots {
	const order = Uint8Array.from({ length: slots.count }, (_, slot) => slot).sort((a, b) => slots.number[a]! - slots.number[b]!)
	return {
		count: slots.count,
		number: _reorder({ from: slots.number, to: new Float64Array(slots.count), order }),
		spread: _reorder({ from: slots.spread, to: new Float64Array(slots.count), order }),
		kind: _reorder({ from: slots.kind, to: new Uint8Array(slots.count), order }),
		anomaly: _reorder({ from: slots.anomaly, to: new Uint8Array(slots.count), order }),
		trojans: _reorder({ from: slots.trojans, to: new Uint8Array(slots.count), order }),
		home: order.indexOf(slots.home),
	}
}

function place({ rng: stream, stars, regions, region, worlds, anomalies, capital }: PlaceParams): Slots {
	const giants = worlds.giants[region]!
	const belts = worlds.belts[region]!
	const filled = giants + belts + worlds.rocky[region]!
	const empty = _rollEmpty({ rng: stream("empty-orbits"), worlds: filled })
	const ordinary = filled + empty
	const range = { min: ORBIT.numberOf(regions.innermost[region]!), max: ORBIT.numberOf(regions.outermost[region]!) }
	const extras = anomalies.type.filter((_, i) => anomalies.region[i] === region)
	const capacity = ordinary + extras.length
	const slots: Slots = {
		count: ordinary,
		number: new Float64Array(capacity),
		spread: new Float64Array(capacity),
		kind: new Uint8Array(capacity),
		anomaly: new Uint8Array(capacity),
		trojans: new Uint8Array(capacity),
		home: NONE,
	}
	const rng = stream("orbit-placement")
	let skip = NONE
	if (ordinary > 0) {
		const base = { stars, regions, region, total: ordinary, range }
		const rolled = _baselineIndex({ ...base, rng: stream("baseline-number") })
		const index = capital ? Math.max(1, Math.min(ordinary, rolled)) : rolled
		const orbits = stream("baseline-orbit")
		const number = _fit({ rng: orbits, range, number: _baselineNumber({ ...base, rng: orbits, index }) })
		const bands = regions.paired ? { from: new Float64Array(0), to: new Float64Array(0) } : REGIONS.bands({ stars, star: regions.host[region]! })
		const zones = { from: bands.from.map(ORBIT.numberOf), to: bands.to.map(ORBIT.numberOf) }
		const baseline: Baseline = { index, number }
		_layOut({ rng, slots, zones, range, total: ordinary, baseline })
		if (index >= 1 && index <= ordinary) skip = index - 1
		if (capital) slots.home = skip
	}
	for (const anomaly of extras) {
		if (anomaly === TROJAN) continue
		const slot = slots.count++
		slots.number[slot] = _randomNumber({ rng, range })
		slots.spread[slot] = _nearestSpread({ slots, ordinary, number: slots.number[slot]! })
		slots.anomaly[slot] = anomaly
	}
	for (const anomaly of extras) if (anomaly === TROJAN && ordinary > 0) slots.trojans[rng.randint({ min: 0, max: ordinary - 1 })]!++
	_assign({ rng, slots, ordinary, kind: EMPTY, count: empty, skip, home: slots.home })
	_assign({ rng, slots, ordinary, kind: GIANT, count: giants, skip, home: slots.home })
	_assign({ rng, slots, ordinary, kind: BELT, count: belts, skip, home: slots.home })
	return _sorted(slots)
}

export const SLOTS = { ROCKY, EMPTY, GIANT, BELT, ORDINARY, INCLINED, RETROGRADE, rollAnomalies, place }
