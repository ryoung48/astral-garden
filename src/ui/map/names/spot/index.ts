import type { FindParams, Run, RunParams, Spot } from "@/ui/map/names/spot/types"

const ANGLES = Float32Array.from([0, 15, -15, 30, -30, 45, -45], (degrees) => (degrees * Math.PI) / 180)
const TILT_COST = 0.35
const OFF_CENTER_COST = 0.6
const ROW_REACH = 0.9
const RIVAL_REACH = 0.7
const ROW_STEP = 0.5
const WIDEST_GAP = 2.4
const MARGIN = 0.8

function _longestRun({ along, across, order, own, row, spacing }: RunParams): Run {
	let best: Run = { start: 0, end: 0 }
	let start = Number.NaN
	let last = Number.NaN
	for (const index of order) {
		const isOwn = index < own
		if (Math.abs(across[index]! - row) > (isOwn ? ROW_REACH : RIVAL_REACH) * spacing) continue
		if (!isOwn) {
			last = Number.NaN
			continue
		}
		const at = along[index]!
		if (!(at - last <= WIDEST_GAP * spacing)) start = at
		last = at
		if (at - start >= best.end - best.start) best = { start, end: at }
	}
	return best
}

function _rivals({ galaxy: { laneAdjOffset, laneAdjList }, systems }: FindParams): Int32Array {
	const own = new Set(systems)
	const rivals = new Set<number>()
	for (const system of systems) {
		for (let i = laneAdjOffset[system]!; i < laneAdjOffset[system + 1]!; i++) if (!own.has(laneAdjList[i]!)) rivals.add(laneAdjList[i]!)
	}
	return Int32Array.from(rivals)
}

function find(params: FindParams): Spot {
	const { galaxy, systems, spacing } = params
	const { positions } = galaxy
	const own = systems.length
	const nearby = Int32Array.of(...systems, ..._rivals(params))
	const along = new Float32Array(nearby.length)
	const across = new Float32Array(nearby.length)
	const order = new Int32Array(nearby.length)
	let best: Spot = { x: 0, y: 0, angle: 0, width: 0 }
	let most = Number.NEGATIVE_INFINITY
	for (const angle of ANGLES) {
		const cos = Math.cos(angle)
		const sin = Math.sin(angle)
		let middle = 0
		let lowest = Number.POSITIVE_INFINITY
		let highest = Number.NEGATIVE_INFINITY
		for (const [index, system] of nearby.entries()) {
			const x = positions[2 * system]!
			const y = positions[2 * system + 1]!
			along[index] = x * cos + y * sin
			across[index] = y * cos - x * sin
			if (index < own) {
				middle += across[index]! / own
				lowest = Math.min(lowest, across[index]!)
				highest = Math.max(highest, across[index]!)
			}
			order[index] = index
		}
		order.sort((a, b) => along[a]! - along[b]!)
		for (let row = lowest; row <= highest; row += ROW_STEP * spacing) {
			const { start, end } = _longestRun({ along, across, order, own, row, spacing })
			const width = end - start + 2 * MARGIN * spacing
			const score = width * (1 - TILT_COST * Math.abs(Math.sin(angle))) - OFF_CENTER_COST * Math.abs(row - middle)
			if (score <= most) continue
			most = score
			const center = (start + end) / 2
			best = { x: center * cos - row * sin, y: center * sin + row * cos, angle, width }
		}
	}
	return best
}

export const SPOT = { find }
