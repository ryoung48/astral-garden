import { WORKER } from "@/ui/workers/client"
import type { SurfaceParams } from "@/ui/workers/surfaces/types"

const draw = WORKER.create<SurfaceParams, ImageBitmap>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }))

export const SURFACES_WORKER = { draw, prepare: draw.start }
