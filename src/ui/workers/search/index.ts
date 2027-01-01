import { SEARCH } from "@/model/search"
import type { Found, PartParams, SearchPart } from "@/model/search/types"
import { SPAN } from "@/shared/span"
import { WORKER } from "@/ui/workers/client"
import type { SearchCommand, SearchHandle, SearchParams } from "@/ui/workers/search/types"

const PART_SIZE = 100

function start({ seed, systemCount, homes, onProgress, onFound, onError }: SearchParams): SearchHandle {
	const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })
	const send = (command: SearchCommand, transfer: Transferable[] = []) => worker.postMessage(command, transfer)
	const pool = WORKER.pool<PartParams, SearchPart>({
		spawn: () => new Worker(new URL("./parts/worker.ts", import.meta.url), { type: "module" }),
		jobs: SPAN.split({ total: systemCount, size: PART_SIZE }).map((span) => ({ seed, homes, ...span })),
		onDone: onProgress,
	})
	let latest: Uint32Array | null = null
	let ready = false
	worker.onmessage = ({ data }: MessageEvent<Found>) => onFound(data)
	worker.onerror = ({ message }) => onError(message)
	pool.results
		.then((parts) => {
			ready = true
			send({ type: "index", parts }, parts.flatMap(SEARCH.buffers))
			if (latest) send({ type: "pick", picks: latest })
		})
		.catch((error: Error) => onError(error.message))
	return {
		pick(picks) {
			latest = picks
			if (ready) send({ type: "pick", picks })
		},
		stop() {
			pool.stop()
			worker.terminate()
		},
	}
}

export const SEARCH_WORKER = { start }
