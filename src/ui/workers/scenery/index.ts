import { WORKER } from "@/ui/workers/client"
import type { Scenery, SceneryParams } from "@/ui/workers/scenery/types"

export const SCENERY_WORKER = {
	build: WORKER.create<SceneryParams, Scenery>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })),
}
