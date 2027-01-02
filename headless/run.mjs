import { mkdtempSync, rmSync } from "node:fs"
import { availableParallelism, tmpdir } from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads"

const JOBS_IN_HAND = 2

async function bundle(file, folder) {
	const { build } = await import("vite")
	const root = path.resolve(import.meta.dirname, "..")
	await build({
		root,
		configFile: false,
		logLevel: "error",
		resolve: { alias: { "@": path.join(root, "src") } },
		ssr: { noExternal: true },
		build: { ssr: path.resolve(file), outDir: folder, emptyOutDir: false, target: "node22", rollupOptions: { output: { entryFileNames: "task.mjs" } } },
	})
	return pathToFileURL(path.join(folder, "task.mjs")).href
}

function runAll({ task, jobs }) {
	const results = new Array(jobs.length)
	const workers = Array.from({ length: Math.min(availableParallelism(), jobs.length) }, () => new Worker(import.meta.filename, { workerData: task }))
	let next = 0
	let left = jobs.length
	return new Promise((resolve, reject) => {
		for (const worker of workers) {
			const give = () => {
				if (next < jobs.length) worker.postMessage({ at: next, job: jobs[next++] })
			}
			worker.on("error", reject)
			worker.on("message", ({ at, result }) => {
				results[at] = result
				if (--left === 0) resolve(results)
				else give()
			})
			for (let hand = 0; hand < JOBS_IN_HAND; hand++) give()
		}
		if (left === 0) resolve(results)
	}).finally(() => Promise.all(workers.map((worker) => worker.terminate())))
}

async function main() {
	const [file, ...words] = process.argv.slice(2)
	if (!file) throw new Error("usage: pnpm headless <task.ts> [name=value ...]")
	const args = Object.fromEntries(words.map((word) => word.split("=", 2)))
	const folder = mkdtempSync(path.join(tmpdir(), "headless-"))
	try {
		const task = await bundle(file, folder)
		const { TASK } = await import(task)
		const began = performance.now()
		const jobs = TASK.jobs(args)
		console.log(TASK.report(await runAll({ task, jobs })))
		console.error(`${jobs.length} jobs in ${((performance.now() - began) / 1000).toFixed(2)} s`)
	} finally {
		rmSync(folder, { recursive: true })
	}
}

if (isMainThread) await main()
else {
	const { TASK } = await import(workerData)
	parentPort.on("message", async ({ at, job }) => parentPort.postMessage({ at, result: await TASK.run(job) }))
}
