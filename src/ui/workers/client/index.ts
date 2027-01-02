import type { Client, Pending, Pool, PoolParams, Request, Response, ServeParams } from "@/ui/workers/client/types"

const SPARED_CORES = 1
const JOBS_IN_HAND = 2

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
	const run = (params: P, transfer: Transferable[] = []) =>
		new Promise<R>((resolve, reject) => {
			const id = ++lastId
			pending.set(id, { resolve, reject })
			start().postMessage({ id, params } satisfies Request<P>, transfer)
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

function pool<J, P, R>({ spawn, jobs, load, onDone }: PoolParams<J, P, R>): Pool {
	const workers: Worker[] = []
	let next = 0
	let done = 0
	let loading: Promise<unknown> = Promise.resolve()
	const stop = () => {
		next = jobs.length
		for (const worker of workers) worker.terminate()
	}
	const work = async (run: Client<P, R>) => {
		while (next < jobs.length) {
			const job = jobs[next++]!
			const loaded = loading.then(() => load(job))
			loading = loaded
			const { params, transfer } = await loaded
			const result = await run(params, transfer)
			onDone({ result, share: ++done / jobs.length })
		}
	}
	const staff = () => {
		const run = create<P, R>(() => {
			const worker = spawn()
			workers.push(worker)
			return worker
		})
		return Promise.all(Array.from({ length: JOBS_IN_HAND }, () => work(run)))
	}
	const cores = Math.max(1, navigator.hardwareConcurrency - SPARED_CORES)
	const staffed = Promise.all(Array.from({ length: Math.min(cores, jobs.length) }, staff))
	return { finished: staffed.then(() => undefined).finally(stop), stop }
}

export const WORKER = { create, serve, pool }
