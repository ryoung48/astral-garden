import type { TotalsParams } from "@/model/system/deposits/totals/types"
import { WORKER } from "@/ui/workers/client"

export const YIELDS_WORKER = {
	total: WORKER.create<TotalsParams, Uint16Array>(() => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })),
}
