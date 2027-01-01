import { HABITABILITY } from "@/model/habitability"
import { FACETS } from "@/model/search/facets"
import type { Found, PartParams, RunParams, SearchPart } from "@/model/search/types"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import { SURVEY } from "@/model/system/survey"

const { WORDS, WORD_BITS, PLACEMENTS } = FACETS
const FIRST_ROWS = 4096
const NO_RANK = -1
const MOST_RANK = 255
const STARS = 0
const WORLDS = 1

function part({ seed, first, count, homes }: PartParams): SearchPart {
	const capitals = new Set(homes)
	const offset = new Int32Array(count + 1)
	let words = new Uint32Array(FIRST_ROWS * WORDS)
	let rank = new Uint8Array(FIRST_ROWS)
	for (let at = 0; at < count; at++) {
		const system = SYSTEM.generate({ seed, system: first + at, capital: capitals.has(first + at) })
		const entities = ENTITIES.count(system)
		const start = offset[at]!
		const end = start + entities
		offset[at + 1] = end
		if (end > rank.length) {
			const roomier = new Uint32Array(words.length * 2)
			roomier.set(words)
			words = roomier
			const longer = new Uint8Array(rank.length * 2)
			longer.set(rank)
			rank = longer
		}
		for (let entity = 0; entity < entities; entity++) {
			const ref = { system, entity }
			FACETS.write({ ...ref, words, row: start + entity })
			if (!ENTITIES.isStar(ref) && !ENTITIES.isBelt(ref)) rank[start + entity] = HABITABILITY.score(SURVEY.setting(ref))
		}
	}
	const rows = offset[count]!
	return { offset, words: words.slice(0, rows * WORDS), rank: rank.slice(0, rows) }
}

function buffers({ offset, words, rank }: SearchPart): ArrayBuffer[] {
	return [offset, words, rank].map((column) => column.buffer as ArrayBuffer)
}

function run({ parts, picks }: RunParams): Found {
	const systemCount = parts.reduce((sum, { offset }) => sum + offset.length - 1, 0)
	const counts = new Uint32Array(WORDS * WORD_BITS)
	const sorted = new Float64Array(systemCount)
	const matched = new Int16Array(systemCount)
	const facets = [PLACEMENTS.filter(({ star }) => star), PLACEMENTS.filter(({ star }) => !star)]
	const wanted = facets.map((group) => group.filter(({ word, mask }) => picks[word]! & mask))
	const shown = wanted[WORLDS]!.length > 0 ? WORLDS : STARS
	const open = [FACETS.none(), FACETS.none()]
	const best = new Int16Array(2)
	const bestRank = new Int16Array(2)
	let found = 0
	let first = 0
	for (const { offset, words, rank } of parts) {
		for (let at = 0; at < offset.length - 1; at++) {
			open[STARS]!.fill(0)
			open[WORLDS]!.fill(0)
			bestRank.fill(NO_RANK)
			const start = offset[at]!
			for (let row = start; row < offset[at + 1]!; row++) {
				const from = row * WORDS
				const about = facets[STARS]!.some(({ word, mask }) => words[from + word]! & mask) ? STARS : WORLDS
				let fails = 0
				let failed = wanted[about]![0]
				for (const facet of wanted[about]!) {
					const asked = picks[facet.word]! & facet.mask
					const held = words[from + facet.word]! & asked
					if (facet.every ? held === asked : held !== 0) continue
					fails++
					failed = facet
				}
				if (fails === 0) {
					for (let word = 0; word < WORDS; word++) open[about]![word]! |= words[from + word]!
					if (rank[row]! > bestRank[about]!) {
						bestRank[about] = rank[row]!
						best[about] = row - start
					}
				} else if (fails === 1 && !failed!.every) open[about]![failed!.word]! |= words[from + failed!.word]! & failed!.mask
			}
			const passes = (about: number) => wanted[about]!.length === 0 || bestRank[about]! > NO_RANK
			for (const about of [STARS, WORLDS]) {
				if (!passes(1 - about)) continue
				for (let word = 0; word < WORDS; word++) {
					for (let left = open[about]![word]!; left !== 0; left &= left - 1) counts[word * WORD_BITS + 31 - Math.clz32(left & -left)]!++
				}
			}
			if (!passes(STARS) || !passes(WORLDS)) continue
			const system = first + at
			matched[system] = best[shown]!
			sorted[found++] = (MOST_RANK - (shown === WORLDS ? bestRank[WORLDS]! : 0)) * systemCount + system
		}
		first += offset.length - 1
	}
	const systems = Int32Array.from(sorted.subarray(0, found).sort(), (key) => key % systemCount)
	return { systems, entities: Int16Array.from(systems, (system) => matched[system]!), counts }
}

export const SEARCH = { part, buffers, run }
