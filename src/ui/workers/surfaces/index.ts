import { WORKER } from "@/ui/workers/client"
import type { SurfaceParams } from "@/ui/workers/surfaces/types"

export const SURFACES_WORKER = {
	draw: WORKER.create<SurfaceParams, ImageBitmap>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })),
}
