import { WORKER } from "@/ui/workers/client"
import type { DrawParams } from "@/ui/workers/surfaces/types"

const draw = WORKER.create<DrawParams, ImageBitmap>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }))

export const SURFACES_WORKER = { draw, prepare: draw.start }
