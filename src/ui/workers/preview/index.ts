import { WORKER } from "@/ui/workers/client"
import type { PreviewParams } from "@/ui/workers/preview/types"

export const PREVIEW_WORKER = {
	draw: WORKER.create<PreviewParams, ImageBitmap>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })),
}
