import { LANGUAGE_FAMILIES } from "@/model/language/families"
import type { CoinParams, CreateParams, Language, OwnParams, PickParams, ReadableParams, RealmParams, WordParams } from "@/model/language/types"
import { RANDOM } from "@/shared/random"
import { TEXT } from "@/shared/text"

const ONSETS = 6
const VOWELS = 3
const MIDDLES = 5
const ENDINGS = 3
const LONG_SHARE = 0.25
const PATIENCE = 200
const SHORTEST = 4
const LONGEST = 10
const MUDDLED = /(.)\1\1|[aeiouäöüø]{4}/
const RUDE = /fuck|shit|cunt|nig+[aeiu]|fag|rape|slut|cock|dick|piss|anus|anal|nazi|cum|sex|kike|coon|porn|puta|wank|twat|homo|gook|whore|bitch|phall/

function _pick({ rng, from, most }: PickParams): Int32Array {
	return rng.shuffle(Int32Array.from(from.keys())).slice(0, most)
}

function _stem({ rng, family, onsets, vowels, middles }: Language): string {
	const sounds = LANGUAGE_FAMILIES.FAMILIES[family]!
	const syllable = () => sounds.vowels[rng.choice(vowels)]! + sounds.middles[rng.choice(middles)]!
	let stem = sounds.onsets[rng.choice(onsets)]! + syllable()
	while (rng.random() < LONG_SHARE) stem += syllable()
	return stem
}

function _isReadable({ word, longest }: ReadableParams): boolean {
	return word.length >= SHORTEST && word.length <= longest && !MUDDLED.test(word) && !RUDE.test(word.replace(/[^a-z]/g, ""))
}

function _isOwn({ language: { peers, share }, word }: OwnParams): boolean {
	return RANDOM.seedToNumber(`word:${word}`) % peers === share
}

function _coin({ language, endings, taken }: CoinParams): string {
	for (let attempt = 0; ; attempt++) {
		const word = _stem(language) + endings[language.rng.choice(language.endings) % endings.length]!
		if (taken.has(word) || !_isReadable({ word, longest: LONGEST + Math.floor(attempt / PATIENCE) }) || !_isOwn({ language, word })) continue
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
		onsets: _pick({ rng, from: sounds.onsets, most: ONSETS }),
		vowels: _pick({ rng, from: sounds.vowels, most: VOWELS }),
		middles: _pick({ rng, from: sounds.middles, most: MIDDLES }),
		endings: _pick({ rng, from: sounds.endings, most: ENDINGS }),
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
