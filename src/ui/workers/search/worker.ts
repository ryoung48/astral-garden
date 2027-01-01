import { SEARCH } from "@/model/search"
import { FACETS } from "@/model/search/facets"
import type { RunParams } from "@/model/search/types"
import type { SearchCommand } from "@/ui/workers/search/types"

const REFRESH_MS = 250

const scope = self as unknown as Worker
const asked: RunParams = { systemCount: 0, parts: [], picks: FACETS.none() }
let refresh = 0

function answer(): void {
	clearTimeout(refresh)
	refresh = 0
	if (asked.parts.length > 0) scope.postMessage(SEARCH.run(asked))
}

scope.onmessage = ({ data }: MessageEvent<SearchCommand>) => {
	if (data.type === "start") asked.systemCount = data.systemCount
	else if (data.type === "pick") {
		asked.picks = data.picks
		answer()
	} else {
		asked.parts.push(data.part)
		if (asked.parts.length === 1) answer()
		else refresh ||= self.setTimeout(answer, REFRESH_MS)
	}
}
