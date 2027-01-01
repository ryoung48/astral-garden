import type { Galaxy, GenerateParams } from "@/model/galaxy/types"
import { WORKER } from "@/ui/workers/client"

export const GALAXY_WORKER = {
	generate: WORKER.create<GenerateParams, Galaxy>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })),
}
