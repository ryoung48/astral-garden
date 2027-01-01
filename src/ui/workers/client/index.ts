import type { Pending, Request, Response, ServeParams } from "@/ui/workers/client/types"

function create<P, R>(spawn: () => Worker): (params: P) => Promise<R> {
	const pending = new Map<number, Pending<R>>()
	let worker: Worker | null = null
	let lastId = 0
	const start = () => {
		const started = spawn()
		started.onmessage = ({ data }: MessageEvent<Response<R>>) => {
			const waiting = pending.get(data.id)!
			pending.delete(data.id)
			if (data.error === null) waiting.resolve(data.result as R)
			else waiting.reject(new Error(data.error))
		}
		started.onerror = (event) => {
			for (const waiting of pending.values()) waiting.reject(new Error(event.message || "worker failed to load"))
			pending.clear()
			worker = null
		}
		return started
	}
	return (params) =>
		new Promise((resolve, reject) => {
			worker ??= start()
			const id = ++lastId
			pending.set(id, { resolve, reject })
			worker.postMessage({ id, params } satisfies Request<P>)
		})
}

function serve<P, R>({ scope, run, transfer }: ServeParams<P, R>): void {
	scope.onmessage = async ({ data }: MessageEvent<Request<P>>) => {
		try {
			const result = await run(data.params)
			scope.postMessage({ id: data.id, result, error: null } satisfies Response<R>, transfer(result))
		} catch (error) {
			scope.postMessage({ id: data.id, result: null, error: error instanceof Error ? error.message : String(error) } satisfies Response<R>)
		}
	}
}

export const WORKER = { create, serve }
