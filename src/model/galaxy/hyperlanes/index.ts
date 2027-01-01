import { Delaunay } from "d3-delaunay"
import { BOUNDS } from "@/model/galaxy/bounds"
import { PARTITIONS } from "@/model/galaxy/hyperlanes/partitions"
import { THINNING } from "@/model/galaxy/hyperlanes/thinning"
import type { ConnectParams, CrampedParams, CrossingParams, Edges, HyperlaneGraph, HyperlaneParams, OpenHomesParams } from "@/model/galaxy/hyperlanes/types"
import { SIZES } from "@/model/galaxy/sizes"
import type { Positions } from "@/model/galaxy/types"
import { CSR } from "@/shared/csr"
import { DISJOINT_SET } from "@/shared/disjoint-set"

const MIN_HOME_LANES = 3

function _delaunayEdges(points: Positions): Edges {
	const flat = new Float64Array(points.x.length * 2)
	for (let i = 0; i < points.x.length; i++) {
		flat[i * 2] = points.x[i]!
		flat[i * 2 + 1] = points.y[i]!
	}
	const { triangles, halfedges } = new Delaunay(flat)
	const ends = new Int32Array(triangles.length * 2)
	const length = new Float64Array(triangles.length)
	let count = 0
	for (let half = 0; half < triangles.length; half++) {
		if (halfedges[half] !== -1 && halfedges[half]! < half) continue
		const u = triangles[half]!
		const v = triangles[half % 3 === 2 ? half - 2 : half + 1]!
		const a = Math.min(u, v)
		const b = Math.max(u, v)
		ends[count * 2] = a
		ends[count * 2 + 1] = b
		length[count] = Math.hypot(points.x[a]! - points.x[b]!, points.y[a]! - points.y[b]!)
		count++
	}
	return { ends: ends.slice(0, count * 2), length: length.slice(0, count) }
}

function _crossesCore({ points, ends, edge, radius }: CrossingParams): boolean {
	const ax = points.x[ends[2 * edge]!]!
	const ay = points.y[ends[2 * edge]!]!
	const dx = points.x[ends[2 * edge + 1]!]! - ax
	const dy = points.y[ends[2 * edge + 1]!]! - ay
	const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy)))
	return Math.hypot(ax + t * dx, ay + t * dy) < radius
}

function _connect({ systemCount, edges, kept, all }: ConnectParams): Int32Array {
	const parent = DISJOINT_SET.create(systemCount)
	const union = (edge: number) => DISJOINT_SET.union({ parent, a: edges.ends[2 * edge]!, b: edges.ends[2 * edge + 1]! })
	for (const edge of kept) union(edge)
	const added = all
		.slice()
		.sort((a, b) => edges.length[a]! - edges.length[b]!)
		.filter(union)
	const result = new Int32Array(kept.length + added.length)
	result.set(kept)
	result.set(added, kept.length)
	return result
}

function _openHomes({ systemCount, edges, lanes, neighbors, homes }: OpenHomesParams): Int32Array {
	const result = new Int32Array(lanes.length + homes.length * MIN_HOME_LANES)
	const present = new Uint8Array(edges.length.length)
	const degree = new Int32Array(systemCount)
	let count = 0
	const add = (edge: number) => {
		result[count++] = edge
		present[edge] = 1
		degree[edges.ends[2 * edge]!]!++
		degree[edges.ends[2 * edge + 1]!]!++
	}
	for (const edge of lanes) add(edge)
	for (const home of homes) {
		const nearest = neighbors.edge.slice(neighbors.offset[home], neighbors.offset[home + 1]).sort((a, b) => edges.length[a]! - edges.length[b]!)
		for (let i = 0; i < nearest.length && degree[home]! < MIN_HOME_LANES; i++) {
			const edge = nearest[i]!
			if (!present[edge]) add(edge)
		}
	}
	return result.slice(0, count)
}

function build({ shape, size, points, homes, rng }: HyperlaneParams): HyperlaneGraph {
	const systemCount = points.x.length
	const edges = _delaunayEdges(points)
	const radius = BOUNDS.coreRadius({ shape, size })
	const triangulated = Int32Array.from(edges.length.keys())
	const all = triangulated.filter((edge) => !_crossesCore({ points, ends: edges.ends, edge, radius }))
	const candidates = all.filter((edge) => edges.length[edge]! <= SIZES.MAX_LANE_LENGTH)
	const neighbors = CSR.build({ nodeCount: systemCount, ends: edges.ends, edges: candidates })
	const partitionOf = PARTITIONS.build({ size, homes, neighbors, rng })
	const { afterBridges, afterCrowds } = THINNING.thin({ size, edges, candidates, neighbors, partitionOf, homeCount: homes.length, rng })
	const connected = _connect({ systemCount, edges, kept: afterCrowds, all })
	const final = _openHomes({ systemCount, edges, lanes: connected, neighbors, homes })
	const lanes = new Int32Array(final.length * 2)
	final.forEach((edge, i) => {
		lanes[i * 2] = edges.ends[2 * edge]!
		lanes[i * 2 + 1] = edges.ends[2 * edge + 1]!
	})
	const adjacency = CSR.build({ nodeCount: systemCount, ends: edges.ends, edges: final })
	const laneTally = Uint32Array.of(
		triangulated.length,
		triangulated.length - all.length,
		all.length - candidates.length,
		candidates.length - afterBridges.length,
		afterBridges.length - afterCrowds.length,
		connected.length - afterCrowds.length,
		final.length - connected.length,
	)
	return { laneCount: final.length, lanes, laneAdjOffset: adjacency.offset, laneAdjList: adjacency.list, partitionOf, laneTally }
}

function excessCramped({ size, partitionOf, homes }: CrampedParams): number {
	const held = new Int32Array(homes.length)
	for (const partition of partitionOf) if (partition < homes.length) held[partition]!++
	const short = held.filter((count) => count < SIZES.HOME_MIN_SYSTEMS[size]!).length
	return Math.max(0, short - SIZES.CRAMPED_ALLOWED[size]!)
}

export const HYPERLANES = { build, excessCramped }
