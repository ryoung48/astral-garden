import type { Styles } from "@/model/language/families/types"
import type { Rng } from "@/shared/random/types"

export type Language = {
	rng: Rng
	family: number
	peers: number
	share: number
	onsets: Int32Array
	vowels: Int32Array
	middles: Int32Array
	endings: string[]
	realms: string[]
	style: Styles
	words: string[]
	taken: Set<string>
}

export type CreateParams = { seed: string; nation: number; family: number; peers: number; share: number }

export type PickParams = { rng: Rng; from: string[]; most: number }

export type ShapeParams = PickParams & { shape: RegExp }

export type CoinParams = { language: Language; endings: string[]; taken: Set<string>; lead: boolean }

export type OwnParams = { language: Language; word: string }

export type ReadableParams = { word: string; longest: number }

export type RealmParams = { language: Language; taken: Set<string> }

export type LocalParams = { language: Language; seed: string; count: number; avoid: string }

export type WordParams = { language: Language; index: number }

export type LeadParams = { language: Language; endings: string[]; body: string }

export type HarmonyParams = { word: string; fronted: Map<string, string> }

export type RollParams<Option> = { rng: Rng; options: Option[] }

export type BodyParams = { language: Language; endings: string[] }
