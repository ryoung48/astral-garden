import { WORKER } from "@/ui/workers/client"
import type { GiantParams } from "@/ui/workers/giants/types"

export const GIANTS_WORKER = {
	draw: WORKER.create<GiantParams, ImageBitmap>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })),
}
