import type { Atlas, Part, PartParams } from "@/model/system/atlas/types"
import { WORKER } from "@/ui/workers/client"
import type { SystemsParams } from "@/ui/workers/systems/types"

const PART_SIZE = 500
const SPARED_CORES = 1

async function generate({ seed, systemCount, homes }: SystemsParams): Promise<Atlas> {
	const parts: Part[] = new Array(Math.ceil(systemCount / PART_SIZE))
	const workers: Worker[] = []
	let next = 0
	const spawn = () => {
		const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })
		workers.push(worker)
		return worker
	}
	const work = async () => {
		const build = WORKER.create<PartParams, Part>(spawn)
		while (next < parts.length) {
			const index = next++
			const first = index * PART_SIZE
			parts[index] = await build({ seed, first, count: Math.min(PART_SIZE, systemCount - first), homes })
		}
	}
	const cores = Math.max(1, navigator.hardwareConcurrency - SPARED_CORES)
	try {
		await Promise.all(Array.from({ length: Math.min(cores, parts.length) }, work))
	} finally {
		for (const worker of workers) worker.terminate()
	}
	return { partSize: PART_SIZE, parts }
}

export const SYSTEMS_WORKER = { generate }
