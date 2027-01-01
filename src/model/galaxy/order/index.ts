import type { Layout } from "@/model/galaxy/order/types"

const GRID = 0xffff

function _spread(value: number): number {
	let spread = (value | (value << 8)) & 0x00ff00ff
	spread = (spread | (spread << 4)) & 0x0f0f0f0f
	spread = (spread | (spread << 2)) & 0x33333333
	return (spread | (spread << 1)) & 0x55555555
}

function spatial({ positions, lanes, homes, partitionOf }: Layout): Layout {
	const count = positions.length / 2
	const extent = positions.reduce((far, value) => Math.max(far, Math.abs(value)), 1)
	const cell = (value: number) => Math.round(((value / extent + 1) / 2) * GRID)
	const code = Float64Array.from({ length: count }, (_, system) => _spread(cell(positions[2 * system]!)) + 2 * _spread(cell(positions[2 * system + 1]!)))
	const previous = Int32Array.from({ length: count }, (_, system) => system).sort((a, b) => code[a]! - code[b]! || a - b)
	const renamed = new Int32Array(count)
	for (let system = 0; system < count; system++) renamed[previous[system]!] = system
	return {
		positions: Float32Array.from({ length: positions.length }, (_, i) => positions[2 * previous[i >> 1]! + (i & 1)]!),
		lanes: lanes.map((system) => renamed[system]!),
		homes: homes.map((system) => renamed[system]!),
		partitionOf: Int32Array.from(previous, (system) => partitionOf[system]!),
	}
}

export const ORDER = { spatial }
