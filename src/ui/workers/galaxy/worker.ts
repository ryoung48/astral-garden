import { GALAXY } from "@/model/galaxy"
import { WORKER } from "@/ui/workers/client"

WORKER.serve({
	scope: self as unknown as Worker,
	run: GALAXY.generate,
	transfer: (galaxy) =>
		[galaxy.positions, galaxy.lanes, galaxy.laneAdjOffset, galaxy.laneAdjList, galaxy.partitionOf, galaxy.homes, galaxy.laneTally].map(
			(array) => array.buffer as ArrayBuffer,
		),
})
