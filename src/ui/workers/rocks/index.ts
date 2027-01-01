import { WORKER } from "@/ui/workers/client"
import type { AtlasParams } from "@/ui/workers/rocks/types"

export const ROCKS_WORKER = {
	atlas: WORKER.create<AtlasParams, ImageBitmap>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })),
}
