import type { Batch } from "@/model/system/generator/types"
import { WORKER } from "@/ui/workers/client"
import type { GeneratorParams } from "@/ui/workers/generator/types"

const run = WORKER.create<GeneratorParams, Batch>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }))

export const GENERATOR_WORKER = { prepare: run.start, run }
