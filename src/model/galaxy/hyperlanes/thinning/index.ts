import type { BridgeParams, CrowdParams, EdgeParams, Graph, SetParams, Thinned, ThinParams } from "@/model/galaxy/hyperlanes/thinning/types"
import { SIZES } from "@/model/galaxy/sizes"

const PRUNE_SHARE = 0.5
const SPARE_BRIDGES = 1
const MAX_DETOUR_HOPS = 20
const CROWDED_DEGREE = 4

function _hasDetour({ graph, edge }: EdgeParams): boolean {
	const { stamp, neighbors, alive } = graph
	let near = graph.near
	let far = graph.far
	let spare = graph.spare
	let nearMark = ++graph.round
	let farMark = ++graph.round
	near[0] = graph.ends[2 * edge]!
	far[0] = graph.ends[2 * edge + 1]!
	stamp[near[0]!] = nearMark
	stamp[far[0]!] = farMark
	let nearCount = 1
	let farCount = 1
	for (let hops = 0; hops < MAX_DETOUR_HOPS && nearCount > 0 && farCount > 0; hops++) {
		if (farCount < nearCount) {
			;[near, far] = [far, near]
			;[nearCount, farCount] = [farCount, nearCount]
			;[nearMark, farMark] = [farMark, nearMark]
		}
		let reached = 0
		for (let head = 0; head < nearCount; head++) {
			const node = near[head]!
			for (let i = neighbors.offset[node]!; i < neighbors.offset[node + 1]!; i++) {
				const next = neighbors.list[i]!
				if (!alive[neighbors.edge[i]!] || stamp[next] === nearMark) continue
				if (stamp[next] === farMark) return true
				stamp[next] = nearMark
				spare[reached++] = next
			}
		}
		;[near, spare] = [spare, near]
		nearCount = reached
	}
	return false
}

function _set({ graph, edge, alive }: SetParams): void {
	graph.alive[edge] = alive ? 1 : 0
	graph.degree[graph.ends[2 * edge]!]! += alive ? 1 : -1
	graph.degree[graph.ends[2 * edge + 1]!]! += alive ? 1 : -1
}

function _remove({ graph, edge }: EdgeParams): boolean {
	_set({ graph, edge, alive: false })
	if (_hasDetour({ graph, edge })) return true
	_set({ graph, edge, alive: true })
	return false
}

function _thinBridges({ size, edges, candidates, partitionOf, homeCount, rng, graph }: BridgeParams): Int32Array {
	const partitionCount = partitionOf.reduce((most, partition) => Math.max(most, partition + 1), 0)
	const least = new Int32Array(partitionCount).map((_, partition) => {
		const home = partition < homeCount
		const min = home ? SIZES.HOME_MIN_BRIDGES[size]! : SIZES.OPEN_MIN_BRIDGES[size]!
		const max = home ? SIZES.HOME_MAX_BRIDGES[size]! : SIZES.OPEN_MAX_BRIDGES[size]!
		return rng.randint({ min, max }) + SPARE_BRIDGES
	})
	const sideA = (edge: number) => partitionOf[edges.ends[2 * edge]!]!
	const sideB = (edge: number) => partitionOf[edges.ends[2 * edge + 1]!]!
	const bridges = candidates.filter((edge) => sideA(edge) !== sideB(edge))
	const held = new Int32Array(partitionCount)
	for (const edge of bridges) {
		held[sideA(edge)]!++
		held[sideB(edge)]!++
	}
	for (const edge of rng.shuffle(bridges)) {
		const a = sideA(edge)
		const b = sideB(edge)
		if (held[a]! <= least[a]! || held[b]! <= least[b]! || !_remove({ graph, edge })) continue
		held[a]!--
		held[b]!--
	}
	return candidates.filter((edge) => graph.alive[edge] === 1)
}

function _thinCrowds({ edges, remaining, rng, graph }: CrowdParams): Int32Array {
	const crowded = (system: number) => graph.degree[system]! >= CROWDED_DEGREE
	const rank = Float64Array.from(remaining, (edge) => edges.length[edge]! * rng.random())
	const order = Int32Array.from(rank.keys()).sort((a, b) => rank[b]! - rank[a]!)
	for (const position of order.subarray(0, Math.floor(order.length * PRUNE_SHARE))) {
		const edge = remaining[position]!
		if (crowded(edges.ends[2 * edge]!) && crowded(edges.ends[2 * edge + 1]!)) _remove({ graph, edge })
	}
	return remaining.filter((edge) => graph.alive[edge] === 1)
}

function thin(params: ThinParams): Thinned {
	const { edges, candidates, neighbors } = params
	const systemCount = neighbors.offset.length - 1
	const graph: Graph = {
		ends: edges.ends,
		neighbors,
		alive: new Uint8Array(edges.length.length),
		degree: new Int32Array(systemCount),
		stamp: new Int32Array(systemCount),
		near: new Int32Array(systemCount),
		far: new Int32Array(systemCount),
		spare: new Int32Array(systemCount),
		round: 0,
	}
	for (const edge of candidates) _set({ graph, edge, alive: true })
	const afterBridges = _thinBridges({ ...params, graph })
	return { afterBridges, afterCrowds: _thinCrowds({ ...params, graph, remaining: afterBridges }) }
}

export const THINNING = { thin }
