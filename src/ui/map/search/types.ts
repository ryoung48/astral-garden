import type { Naming } from "@/model/naming/types"
import type { Found } from "@/model/search/types"
import type { Snapshot } from "@/model/world/types"

export type Search = {
	picks: Uint32Array
	active: boolean
	found: Found | null
	progress: number
	error: string | null
	toggle: (option: number) => void
	clear: () => void
	open: () => void
}

export type Visit = { system: number; entity: number }

export type SearchPanelProps = {
	search: Search
	seed: string
	homes: Int32Array
	naming: Naming
	snapshot: Snapshot
	onLocate: (system: number) => void
	onOpen: (visit: Visit) => void
}
