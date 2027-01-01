export type Request<T> = { id: number; params: T }

export type Response<T> = { id: number; result: T; error: null } | { id: number; result: null; error: string }

export type Client<P, R> = ((params: P) => Promise<R>) & { start: () => void }

export type ServeParams<P, R> = { scope: Worker; run: (params: P) => R | Promise<R>; transfer: (result: R) => Transferable[] }

export type Pending<R> = { resolve: (result: R) => void; reject: (error: Error) => void }

export type PoolParams<P, R> = { spawn: () => Worker; jobs: P[]; onDone?: (done: { result: R; share: number }) => void }

export type Pool<R> = { results: Promise<R[]>; stop: () => void }
