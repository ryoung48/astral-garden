import { SEARCH } from "@/model/search"
import { WORKER } from "@/ui/workers/client"

WORKER.serve({ scope: self as unknown as Worker, run: SEARCH.part, transfer: SEARCH.buffers })
