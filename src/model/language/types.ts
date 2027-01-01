import type { Rng } from "@/shared/random/types"

export type Language = {
	rng: Rng
	family: number
	peers: number
	share: number
	onsets: Int32Array
	vowels: Int32Array
	middles: Int32Array
	endings: Int32Array
	stop: number
	accent: number
	words: string[]
	taken: Set<string>
}

export type CreateParams = { seed: string; nation: number; family: number; peers: number; share: number }

export type PickParams = { rng: Rng; from: string[]; most: number }

export type CoinParams = { language: Language; endings: string[]; taken: Set<string> }

export type OwnParams = { language: Language; word: string }

export type ReadableParams = { word: string; longest: number }

export type RealmParams = { language: Language; taken: Set<string> }

export type WordParams = { language: Language; index: number }
