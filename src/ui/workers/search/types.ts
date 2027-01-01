import type { Found, SearchPart } from "@/model/search/types"

export type SearchCommand = { type: "start"; systemCount: number } | { type: "add"; part: SearchPart } | { type: "pick"; picks: Uint32Array }

export type SearchParams = {
	seed: string
	systemCount: number
	homes: Int32Array
	onProgress: (share: number) => void
	onFound: (found: Found) => void
	onError: (message: string) => void
}

export type SearchHandle = { pick: (picks: Uint32Array) => void; stop: () => void }
