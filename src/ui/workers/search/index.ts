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
		onDone({ result, share }) {
			send({ type: "add", part: result }, SEARCH.buffers(result))
			onProgress(share)
		},
	})
	send({ type: "start", systemCount })
	worker.onmessage = ({ data }: MessageEvent<Found>) => onFound(data)
	worker.onerror = ({ message }) => onError(message)
	pool.results.catch((error: Error) => onError(error.message))
	return {
		pick: (picks) => send({ type: "pick", picks }),
		stop() {
			pool.stop()
			worker.terminate()
		},
	}
}

export const SEARCH_WORKER = { start }
