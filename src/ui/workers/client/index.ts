import type { Client, Pending, Request, Response, ServeParams } from "@/ui/workers/client/types"

function create<P, R>(spawn: () => Worker): Client<P, R> {
	const pending = new Map<number, Pending<R>>()
	let worker: Worker | null = null
	let lastId = 0
	const _spawn = () => {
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
	const start = () => {
		worker ??= _spawn()
		return worker
	}
	const run = (params: P) =>
		new Promise<R>((resolve, reject) => {
			const id = ++lastId
			pending.set(id, { resolve, reject })
			start().postMessage({ id, params } satisfies Request<P>)
		})
	return Object.assign(run, { start })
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
