import { LANGUAGE_FAMILIES } from "@/model/language/families"
import type { CoinParams, CreateParams, Language, OwnParams, PickParams, ReadableParams, RealmParams, WordParams } from "@/model/language/types"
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
const PATIENCE = 200
const SHORTEST = 3
const LONGEST = Uint8Array.of(7, 10, 13)
const ACCENTS = /\p{M}/gu
const MUDDLED = /(.)\1\1|[aeiouæø]{4}/
const RUDE = /fuck|shit|cunt|nig+[aeiu]|fag|rape|slut|cock|dick|piss|anus|anal|nazi|cum|sex|kike|coon|porn|puta|wank|twat|homo|gook|whore|bitch|phall/

function _pick({ rng, from, most }: PickParams): Int32Array {
	return rng.shuffle(Int32Array.from(from.keys())).slice(0, most)
}

function _stem({ rng, family, onsets, vowels, middles, stop, accent }: Language): string {
	const sounds = LANGUAGE_FAMILIES.FAMILIES[family]!
	const accents = sounds.accents[accent]!
	const extra = EXTRA_SYLLABLE[sounds.length]!
	let stem = sounds.onsets[rng.choice(onsets)]!
	for (let count = 0; count < SYLLABLES[sounds.length]! || rng.random() < extra; count++) {
		const vowel = sounds.vowels[rng.choice(vowels)]!
		stem += (count === 0 ? (accents.get(vowel) ?? vowel) : vowel) + sounds.middles[rng.choice(middles)]!
	}
	const mark = sounds.stops[stop]!
	if (rng.random() >= STOPPED || (mark === HYPHEN && stem.length < HYPHENATED_FROM)) return stem
	return stem + mark
}

function _isReadable({ word, longest }: ReadableParams): boolean {
	const plain = word.normalize("NFD").replace(ACCENTS, "")
	return word.length >= SHORTEST && word.length <= longest && !MUDDLED.test(plain) && !RUDE.test(plain.replace(/[^a-z]/g, ""))
}

function _isOwn({ language: { peers, share }, word }: OwnParams): boolean {
	return RANDOM.seedToNumber(`word:${word}`) % peers === share
}

function _coin({ language, endings, taken }: CoinParams): string {
	const { length } = LANGUAGE_FAMILIES.FAMILIES[language.family]!
	for (let attempt = 0; ; attempt++) {
		const word = _stem(language) + endings[language.rng.choice(language.endings) % endings.length]!
		if (taken.has(word) || !_isReadable({ word, longest: LONGEST[length]! + Math.floor(attempt / PATIENCE) }) || !_isOwn({ language, word })) continue
		taken.add(word)
		return TEXT.capitalize(word)
	}
}

function create({ seed, nation, family, peers, share }: CreateParams): Language {
	const rng = RANDOM.create(RANDOM.seedToNumber(`language:${seed}:${nation}`))
	const sounds = LANGUAGE_FAMILIES.FAMILIES[family]!
	return {
		rng,
		family,
		peers,
		share,
		onsets: _pick({ rng, from: sounds.onsets, most: ONSETS[sounds.length]! }),
		vowels: _pick({ rng, from: sounds.vowels, most: VOWELS }),
		middles: _pick({ rng, from: sounds.middles, most: MIDDLES }),
		endings: _pick({ rng, from: sounds.endings, most: ENDINGS[sounds.length]! }),
		stop: rng.randint({ min: 0, max: sounds.stops.length - 1 }),
		accent: rng.randint({ min: 0, max: sounds.accents.length - 1 }),
		words: [],
		taken: new Set(),
	}
}

function realm({ language, taken }: RealmParams): string {
	return _coin({ language, endings: LANGUAGE_FAMILIES.FAMILIES[language.family]!.realms, taken })
}

function word({ language, index }: WordParams): string {
	const { endings } = LANGUAGE_FAMILIES.FAMILIES[language.family]!
	while (language.words.length <= index) language.words.push(_coin({ language, endings, taken: language.taken }))
	return language.words[index]!
}

export const LANGUAGE = { create, realm, word }
