import type { Batch } from "@/model/system/generator/types"
import { SPAN } from "@/shared/span"
import { WORKER } from "@/ui/workers/client"
import { GENERATOR_WORKER } from "@/ui/workers/generator"
import type { BuildParams, Scenery, SceneryParams } from "@/ui/workers/scenery/types"

const PART_SIZE = 32768
const draw = WORKER.create<SceneryParams, Scenery>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }))

async function build({ seed, positions, homes }: BuildParams): Promise<Scenery> {
	const parts: Batch[] = []
	for (const span of SPAN.split({ total: positions.length / 2, size: PART_SIZE })) {
		parts.push(await GENERATOR_WORKER.run({ seed, homes, systems: SPAN.numbers(span), only: "stars" }))
	}
	return draw(
		{ parts, partSize: PART_SIZE, positions },
		parts.map(({ systems }) => systems),
	)
}

export const SCENERY_WORKER = { build }
