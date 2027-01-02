import { LANGUAGE_FAMILIES } from "@/model/language/families"
import type {
	BodyParams,
	CoinParams,
	CreateParams,
	HarmonyParams,
	Language,
	LeadParams,
	LocalParams,
	OwnParams,
	PickParams,
	ReadableParams,
	RealmParams,
	RollParams,
	ShapeParams,
	WordParams,
} from "@/model/language/types"
import { RANDOM } from "@/shared/random"
import { TEXT } from "@/shared/text"

const ONSETS = Uint8Array.of(12, 6, 6)
const VOWELS = 3
const MIDDLES = 5
const ENDINGS = Uint8Array.of(5, 3, 3)
const SYLLABLES = Uint8Array.of(0, 1, 1)
const EXTRA_SYLLABLE = Float64Array.of(0.3, 0.25, 0.6)
const STOPPED = 0.5
const HYPHEN = "-"
const HYPHENATED_FROM = 3
const PARTICLE_SHARE = 0.4
const PAIR_SHARE = 0.5
const DOUBLED = /^[bcdfgklmnpqrstvz]$/
const VOWEL = /[aeiouáàâåäæāéèêëėíîïīóôöøōúûüū]/
const EVERY_VOWEL = new RegExp(VOWEL, "g")
const FRONT = /[eiäæéèêëėíîïīöøü]/
const BACKED = new Map([..."eiäöü"].map((letter, index) => [letter, "auaou"[index]!]))
const SETTLED_BITS = 8
const PATIENCE = 200
const SHORTEST = 3
const LONGEST = Uint8Array.of(7, 10, 13)
const ACCENTS = /\p{M}/gu
const MUDDLED = /(.)\1\1|[aeiouæø]{4}/
const RUDE = /fuck|shit|cunt|nig+[aeiu]|fag|rape|slut|cock|dick|piss|anus|anal|nazi|cum|sex|kike|coon|porn|puta|wank|twat|homo|gook|whore|bitch|phall/

function _shaped({ rng, from, most, shape }: ShapeParams): string[] {
	const fitting = from.filter((ending) => shape.test(ending))
	return Array.from(_pick({ rng, from: fitting, most }), (ending) => fitting[ending]!)
}

function _pick({ rng, from, most }: PickParams): Int32Array {
	return rng.shuffle(Int32Array.from(from.keys())).slice(0, most)
}

function _roll<Option>({ rng, options }: RollParams<Option>): Option {
	return options[rng.randint({ min: 0, max: options.length - 1 })]!
}

function _stem({ rng, family, onsets, vowels, middles, style }: Language): string {
	const sounds = LANGUAGE_FAMILIES.FAMILIES[family]!
	const extra = EXTRA_SYLLABLE[sounds.length]!
	let doubled = false
	let stem = sounds.onsets[rng.choice(onsets)]!
	for (let count = 0; count < SYLLABLES[sounds.length]! || rng.random() < extra; count++) {
		const vowel = sounds.vowels[rng.choice(vowels)]!
		const middle = sounds.middles[rng.choice(middles)]!
		const double: boolean = style.doubles && !doubled && DOUBLED.test(middle)
		stem += (count === 0 ? (style.accents.get(vowel) ?? vowel) : vowel) + (double ? middle + middle : middle)
		doubled ||= double
	}
	if (doubled || rng.random() >= STOPPED || (style.stops === HYPHEN && stem.length < HYPHENATED_FROM)) return stem
	return stem + style.stops
}

function _harmonize({ word, fronted }: HarmonyParams): string {
	const first = word.match(VOWEL)
	if (fronted.size === 0 || !first) return word
	const swaps = FRONT.test(first[0]) ? fronted : BACKED
	const plain = (letter: string) => (FRONT.test(letter) ? letter : letter.normalize("NFD").charAt(0))
	return word.replace(/./gu, (letter) => swaps.get(plain(letter)) ?? letter)
}

function _echo(word: string): string {
	const first = word.match(VOWEL)
	return first ? word.replace(EVERY_VOWEL, first[0]) : word
}

function _body({ language, endings }: BodyParams): string {
	const { rng, style } = language
	const stem = _stem(language)
	const ending = endings[rng.randint({ min: 0, max: endings.length - 1 })]!
	const word = style.mirrors ? stem + ending + [...stem].reverse().join("") : stem + ending
	return _harmonize({ word: style.echoes ? _echo(word) : word, fronted: style.harmonies })
}

function _lead({ language: { rng, family, onsets, style }, endings, body }: LeadParams): string {
	const particle = style.particles[rng.randint({ min: 0, max: style.particles.length - 1 })]
	if (particle && rng.random() < PARTICLE_SHARE && !body.includes(particle.at(-1)!)) return particle
	if (!style.pairs || rng.random() >= PAIR_SHARE) return ""
	return `${LANGUAGE_FAMILIES.FAMILIES[family]!.onsets[rng.choice(onsets)]}${endings[rng.randint({ min: 0, max: endings.length - 1 })]} `
}

function _isReadable({ word, longest }: ReadableParams): boolean {
	if (word.length < SHORTEST || word.length > longest) return false
	const plain = word.normalize("NFD").replace(ACCENTS, "")
	return !MUDDLED.test(plain) && !RUDE.test(plain.replace(/[^a-z]/g, ""))
}

function _isOwn({ language: { peers, share }, word }: OwnParams): boolean {
	return (RANDOM.seedToNumber(`word:${word}`) >>> SETTLED_BITS) % peers === share
}

function _coin({ language, endings, taken, lead: led }: CoinParams): string {
	const { family, style } = language
	const longest = LONGEST[LANGUAGE_FAMILIES.FAMILIES[family]!.length]!
	for (let attempt = 0; ; attempt++) {
		const body = _body({ language, endings })
		if (taken.has(body) || !_isOwn({ language, word: body }) || !_isReadable({ word: body, longest: longest + Math.floor(attempt / PATIENCE) })) continue
		const lead = led ? _lead({ language, endings, body }) : ""
		const isPart = style.particles.includes(lead)
		const name = isPart ? lead + TEXT.capitalize(body) : _harmonize({ word: lead + body, fronted: style.harmonies })
		if (!_isReadable({ word: name, longest: name.length })) continue
		taken.add(body)
		return isPart ? name : name.split(" ").map(TEXT.capitalize).join(" ")
	}
}

function create({ seed, nation, family, peers, share }: CreateParams): Language {
	const rng = RANDOM.create(RANDOM.seedToNumber(`language:${seed}:${nation}`))
	const sounds = LANGUAGE_FAMILIES.FAMILIES[family]!
	const style = {
		stops: _roll({ rng, options: sounds.stops }),
		accents: _roll({ rng, options: sounds.accents }),
		harmonies: _roll({ rng, options: sounds.harmonies }),
		doubles: _roll({ rng, options: sounds.doubles }),
		mirrors: _roll({ rng, options: sounds.mirrors }),
		echoes: _roll({ rng, options: sounds.echoes }),
		particles: _roll({ rng, options: sounds.particles }),
		pairs: _roll({ rng, options: sounds.pairs }),
		shapes: _roll({ rng, options: sounds.shapes }),
	}
	const shape = style.shapes
	return {
		rng,
		family,
		peers,
		share,
		onsets: _pick({ rng, from: sounds.onsets, most: ONSETS[sounds.length]! }),
		vowels: _pick({ rng, from: sounds.vowels, most: VOWELS }),
		middles: _pick({ rng, from: sounds.middles, most: MIDDLES }),
		endings: _shaped({ rng, from: sounds.endings, most: ENDINGS[sounds.length]!, shape }),
		realms: _shaped({ rng, from: sounds.realms, most: 1, shape }),
		style,
		words: [],
		taken: new Set(),
	}
}

function realm({ language, taken }: RealmParams): string {
	return _coin({ language, endings: language.realms, taken, lead: false })
}

function word({ language, index }: WordParams): string {
	while (language.words.length <= index) language.words.push(_coin({ language, endings: language.endings, taken: language.taken, lead: true }))
	return language.words[index]!
}

function local({ language, seed, count, avoid }: LocalParams): string[] {
	const own = { ...language, rng: RANDOM.create(RANDOM.seedToNumber(seed)) }
	const taken = new Set<string>()
	const words: string[] = []
	while (words.length < count) {
		const coined = _coin({ language: own, endings: own.endings, taken, lead: true })
		if (coined !== avoid) words.push(coined)
	}
	return words
}

export const LANGUAGE = { create, realm, word, local }
