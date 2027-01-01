import { ATLAS } from "@/model/system/atlas"
import { WORKER } from "@/ui/workers/client"

WORKER.serve({ scope: self as unknown as Worker, run: ATLAS.part, transfer: ATLAS.buffers })
