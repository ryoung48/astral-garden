import { useCallback, useEffect, useRef, useState } from "react"
import type { Galaxy } from "@/model/galaxy/types"
import { FACETS } from "@/model/search/facets"
import type { Found } from "@/model/search/types"
import type { Search } from "@/ui/map/search/types"
import { SEARCH_WORKER } from "@/ui/workers/search"
import type { SearchHandle } from "@/ui/workers/search/types"

export function useSearch({ galaxy, seed }: { galaxy: Galaxy; seed: string }): Search {
	const handle = useRef<SearchHandle | null>(null)
	const [opened, setOpened] = useState(false)
	const [picks, setPicks] = useState(FACETS.none)
	const [found, setFound] = useState<Found | null>(null)
	const [progress, setProgress] = useState(0)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		if (!opened) return
		const { systemCount, homes } = galaxy
		const started = SEARCH_WORKER.start({ seed, systemCount, homes, onProgress: setProgress, onFound: setFound, onError: setError })
		handle.current = started
		return started.stop
	}, [opened, galaxy, seed])

	useEffect(() => {
		if (opened) handle.current?.pick(picks)
	}, [opened, picks])

	return {
		picks,
		active: picks.some((word) => word !== 0),
		found,
		progress,
		error,
		toggle: useCallback((option: number) => setPicks((held) => FACETS.toggle({ picks: held, option })), []),
		clear: useCallback(() => setPicks(FACETS.none()), []),
		open: useCallback(() => setOpened(true), []),
	}
}
