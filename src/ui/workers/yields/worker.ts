import { DEPOSIT_TOTALS } from "@/model/system/deposits/totals"
import { WORKER } from "@/ui/workers/client"

WORKER.serve({ scope: self as unknown as Worker, run: DEPOSIT_TOTALS.of, transfer: (totals) => [totals.buffer as ArrayBuffer] })
