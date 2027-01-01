import type { ColumnParams, Grid, GridParams, NearParams, PointParams, WithinParams } from "@/model/galaxy/placement/grid/types"

const EMPTY = -1
const MARGIN_CELLS = 2

function create({ cellSize, extent, points }: GridParams): Grid {
	const side = 2 * (Math.ceil(extent / cellSize) + MARGIN_CELLS)
	return { cellSize, side, head: new Int32Array(side * side).fill(EMPTY), next: new Int32Array(points.x.length).fill(EMPTY), points }
}

function _column({ grid, value }: ColumnParams): number {
	return Math.floor(value / grid.cellSize) + grid.side / 2
}

function _cellOf({ grid, index }: PointParams): number {
	return _column({ grid, value: grid.points.x[index]! }) * grid.side + _column({ grid, value: grid.points.y[index]! })
}

function insert({ grid, index }: PointParams): void {
	const cell = _cellOf({ grid, index })
	grid.next[index] = grid.head[cell]!
	grid.head[cell] = index
}

function remove({ grid, index }: PointParams): void {
	const cell = _cellOf({ grid, index })
	if (grid.head[cell] === index) {
		grid.head[cell] = grid.next[index]!
		return
	}
	let before = grid.head[cell]!
	while (grid.next[before] !== index) before = grid.next[before]!
	grid.next[before] = grid.next[index]!
}

function near({ grid, x, y, ignore }: NearParams): boolean {
	const column = _column({ grid, value: x })
	const row = _column({ grid, value: y })
	const squared = grid.cellSize * grid.cellSize
	for (let dx = -1; dx <= 1; dx++) {
		for (let dy = -1; dy <= 1; dy++) {
			for (let i = grid.head[(column + dx) * grid.side + row + dy]!; i !== EMPTY; i = grid.next[i]!) {
				if (i === ignore) continue
				const ex = grid.points.x[i]! - x
				const ey = grid.points.y[i]! - y
				if (ex * ex + ey * ey < squared) return true
			}
		}
	}
	return false
}

function within({ grid, x, y, found }: WithinParams): void {
	const column = _column({ grid, value: x })
	const row = _column({ grid, value: y })
	const squared = grid.cellSize * grid.cellSize
	for (let dx = -1; dx <= 1; dx++) {
		for (let dy = -1; dy <= 1; dy++) {
			for (let i = grid.head[(column + dx) * grid.side + row + dy]!; i !== EMPTY; i = grid.next[i]!) {
				const ex = grid.points.x[i]! - x
				const ey = grid.points.y[i]! - y
				if (ex * ex + ey * ey <= squared) found.push(i)
			}
		}
	}
}

export const GRID = { create, insert, remove, near, within }
