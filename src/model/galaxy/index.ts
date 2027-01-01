import { BOUNDS } from "@/model/galaxy/bounds"
import { HOMES } from "@/model/galaxy/homes"
import { HYPERLANES } from "@/model/galaxy/hyperlanes"
import { ORDER } from "@/model/galaxy/order"
import { PLACEMENT } from "@/model/galaxy/placement"
import { SHAPES } from "@/model/galaxy/shapes"
import { SIZES } from "@/model/galaxy/sizes"
import type { AssembleParams, Galaxy, GenerateParams } from "@/model/galaxy/types"
import { CSR } from "@/shared/csr"
import { RANDOM } from "@/shared/random"

const MAX_ATTEMPTS = 5

function _assemble({ shape, size, points, homes, graph }: AssembleParams): Galaxy {
	const systemCount = points.x.length
	const positions = new Float32Array(systemCount * 2)
	for (let i = 0; i < systemCount; i++) {
		positions[2 * i] = points.x[i]!
		positions[2 * i + 1] = points.y[i]!
	}
	const ordered = ORDER.spatial({ positions, lanes: graph.lanes, homes, partitionOf: graph.partitionOf })
	const edges = Int32Array.from({ length: graph.laneCount }, (_, lane) => lane)
	const adjacency = CSR.build({ nodeCount: systemCount, ends: ordered.lanes, edges })
	return { ...graph, ...ordered, laneAdjOffset: adjacency.offset, laneAdjList: adjacency.list, systemCount, radius: BOUNDS.outerRadius({ shape, size }) }
}

function generate({ seed, shape: shapeId, size: sizeId }: GenerateParams): Galaxy {
	const shape = SHAPES.indexOf(shapeId)
	const size = SIZES.indexOf(sizeId)
	const baseSeed = RANDOM.seedToNumber(seed)
	let best: AssembleParams | null = null
	let fewest = Number.POSITIVE_INFINITY
	for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
		const rng = RANDOM.create(baseSeed + attempt)
		const points = PLACEMENT.generate({ shape, size, rng })
		const homes = HOMES.select({ shape, size, points, rng })
		if (!homes) continue
		const graph = HYPERLANES.build({ shape, size, points, homes, rng })
		const excess = HYPERLANES.excessCramped({ size, partitionOf: graph.partitionOf, homes })
		if (excess >= fewest) continue
		fewest = excess
		best = { shape, size, points, homes, graph }
		if (excess === 0) break
	}
	if (!best) throw new Error(`no valid galaxy for ${shapeId} seed ${seed}`)
	return _assemble(best)
}

export const GALAXY = { generate }
