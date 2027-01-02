import { EARTHLY } from "@/model/language/families/earthly"
import { INVENTED } from "@/model/language/families/invented"
import type { AssignParams, Family, LengthId, ShapeId } from "@/model/language/families/types"
import { RANDOM } from "@/shared/random"

const LENGTHS: readonly LengthId[] = ["short", "medium", "long"]
const ENDS: Record<ShapeId, RegExp> = { "": /$/, v: /[aeiouyäöü]$/, c: /[^aeiouyäöü]$/ }
const NONE = "_"
const SPACE = "~"

function _options<Option>(source: string, read: (option: string) => Option): Option[] {
	return source.split(" ").map((option) => read(option === NONE ? "" : option))
}

function _list(source: string): string[] {
	return source === "" ? [] : source.split(",")
}

function _swaps(source: string): Map<string, string> {
	return new Map(_list(source).map((pair) => pair.split(":") as [string, string]))
}

const FAMILIES: Family[] = [...EARTHLY.SOURCES, ...INVENTED.SOURCES].map((source) => ({
	onsets: source.onsets.split(" "),
	vowels: source.vowels.split(" "),
	middles: source.middles.split(" "),
	endings: source.endings.split(" "),
	realms: source.realms.split(" "),
	stops: _options(source.stops, String),
	accents: _options(source.accents, _swaps),
	harmonies: _options(source.harmonies, _swaps),
	doubles: _options(source.doubles, Boolean),
	mirrors: _options(source.mirrors, Boolean),
	echoes: _options(source.echoes, Boolean),
	particles: _options(source.particles, (option) => _list(option.replaceAll(SPACE, " "))),
	pairs: _options(source.pairs, Boolean),
	shapes: _options(source.shapes, (option) => ENDS[option as ShapeId]),
	length: LENGTHS.indexOf(source.length),
}))

function isInvented(family: number): boolean {
	return family >= EARTHLY.SOURCES.length
}

function _order(seed: string): number[] {
	const shuffled = RANDOM.create(RANDOM.seedToNumber(`families:${seed}`)).shuffle(Int32Array.from(FAMILIES.keys()))
	const invented = shuffled.filter(isInvented)
	const earthly = shuffled.filter((family) => !isInvented(family))
	return Array.from(earthly, (family, place) => (place < invented.length ? [invented[place]!, family] : [family])).flat()
}

function assign({ positions, homes, seed }: AssignParams): Uint8Array {
	const order = _order(seed)
	const assigned = new Uint8Array(homes.length)
	const nearest = new Float64Array(FAMILIES.length)
	for (let nation = 0; nation < homes.length; nation++) {
		const home = homes[nation]!
		nearest.fill(Number.POSITIVE_INFINITY)
		for (let other = 0; other < nation; other++) {
			const away = (positions[2 * home]! - positions[2 * homes[other]!]!) ** 2 + (positions[2 * home + 1]! - positions[2 * homes[other]! + 1]!) ** 2
			if (away < nearest[assigned[other]!]!) nearest[assigned[other]!] = away
		}
		assigned[nation] = order.reduce((best, family) => (nearest[family]! > nearest[best]! ? family : best))
	}
	return assigned
}

export const LANGUAGE_FAMILIES = { FAMILIES, isInvented, assign }
