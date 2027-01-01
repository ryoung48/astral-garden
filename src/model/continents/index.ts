import type { ContinentParams, Continents, CountParams, Pieces, SplitParams } from "@/model/continents/types"
import { DICE } from "@/shared/dice"

const GATHERINGS = [
	"extremely dispersed",
	"very dispersed",
	"dispersed",
	"scattered",
	"slightly scattered",
	"mixed",
	"slightly gathered",
	"gathered",
	"concentrated",
	"very concentrated",
	"extremely concentrated",
] as const
const MOST_GATHERED = GATHERINGS.length - 1
const SINGLE = 9
const MAJOR_FROM = Float64Array.of(0, 0.05, 0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9, 0.95)
const MAJOR_TO = Float64Array.of(0, 0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9, 0.95, 1)
const LEAST_MAJOR = 0.05
const MOST_MAJOR = 0.15
const LEAST_MINOR = 0.01
const MOST_MINOR = 0.05

function _count({ rng, share, min, max }: CountParams): number {
	let count = 0
	let left = share
	while (left > min) {
		const size = rng.uniform({ min, max })
		if (size > left) break
		left -= size
		count++
	}
	return count
}

function _split({ rng, share, gathering }: SplitParams): Pieces {
	const gathered = rng.uniform({ min: MAJOR_FROM[gathering]!, max: MAJOR_TO[gathering]! })
	const scraps = rng.uniform({ min: 0.05, max: 0.5 }) * Math.max(0.1, 1 - gathered)
	const rolled = gathered * share
	const counted = rolled < LEAST_MAJOR ? 0 : gathering >= SINGLE ? 1 : _count({ rng, share: rolled, min: LEAST_MAJOR, max: MOST_MAJOR })
	const major = counted > 0 ? rolled : 0
	const middling = (1 - gathered) * (1 - scraps) * share + rolled - major
	const minorCount = _count({ rng, share: middling, min: LEAST_MINOR, max: MOST_MINOR })
	const minor = minorCount > 0 ? middling : 0
	return { major, majorCount: counted, minor, minorCount, small: Math.max(0, share - major - minor) }
}

function roll({ rng, water }: ContinentParams): Continents {
	const gathering = DICE.two(rng) - 2
	return { gathering, land: _split({ rng, share: 1 - water, gathering }), sea: _split({ rng, share: water, gathering }) }
}

export const CONTINENTS = { GATHERINGS, MOST_GATHERED, roll }
