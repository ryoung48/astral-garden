import type { Atlas, Part, PartParams } from "@/model/system/atlas/types"
import { SPAN } from "@/shared/span"
import { WORKER } from "@/ui/workers/client"
import type { SystemsParams } from "@/ui/workers/systems/types"

const PART_SIZE = 500

async function generate({ seed, systemCount, homes }: SystemsParams): Promise<Atlas> {
	const { results } = WORKER.pool<PartParams, Part>({
		spawn: () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
		jobs: SPAN.split({ total: systemCount, size: PART_SIZE }).map((span) => ({ seed, homes, ...span })),
	})
	return { partSize: PART_SIZE, parts: await results }
}

export const SYSTEMS_WORKER = { generate }
