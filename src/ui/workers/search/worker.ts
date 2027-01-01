import { SEARCH } from "@/model/search"
import type { SearchPart } from "@/model/search/types"
import type { SearchCommand } from "@/ui/workers/search/types"

const scope = self as unknown as Worker
let parts: SearchPart[] = []

scope.onmessage = ({ data }: MessageEvent<SearchCommand>) => {
	if (data.type === "index") {
		parts = data.parts
		return
	}
	scope.postMessage(SEARCH.run({ parts, picks: data.picks }))
}
