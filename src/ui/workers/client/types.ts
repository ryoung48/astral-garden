export type Request<T> = { id: number; params: T }

export type Response<T> = { id: number; result: T; error: null } | { id: number; result: null; error: string }

export type Client<P, R> = ((params: P, transfer?: Transferable[]) => Promise<R>) & { start: () => void }

export type ServeParams<P, R> = { scope: Worker; run: (params: P) => R | Promise<R>; transfer: (result: R) => Transferable[] }

export type Pending<R> = { resolve: (result: R) => void; reject: (error: Error) => void }

export type Loaded<P> = { params: P; transfer: Transferable[] }

export type PoolParams<J, P, R> = {
	spawn: () => Worker
	jobs: J[]
	load: (job: J) => Promise<Loaded<P>>
	onDone: (done: { result: R; share: number }) => void
}

export type Pool = { finished: Promise<void>; stop: () => void }
