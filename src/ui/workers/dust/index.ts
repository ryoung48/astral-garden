import { WORKER } from "@/ui/workers/client"
import type { DustParams } from "@/ui/workers/dust/types"

export const DUST_WORKER = {
	draw: WORKER.create<DustParams, ImageBitmap>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })),
}
