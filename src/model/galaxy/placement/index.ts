import { Delaunay } from "d3-delaunay"
import { BOUNDS } from "@/model/galaxy/bounds"
import { GRID } from "@/model/galaxy/placement/grid"
import { SAMPLING } from "@/model/galaxy/placement/sampling"
import type {
	Candidate,
	CentroidParams,
	ComponentParams,
	FillParams,
	InsideParams,
	PlacementParams,
	RelaxParams,
	RingPointsParams,
	StragglerParams,
} from "@/model/galaxy/placement/types"
import { SHAPES } from "@/model/galaxy/shapes"
import { SIZES } from "@/model/galaxy/sizes"
import type { Positions } from "@/model/galaxy/types"
import { DISJOINT_SET } from "@/shared/disjoint-set"

const MAX_ATTEMPTS_PER_STAR = 2000
const LINK_DISTANCE_MARGIN = 0.8
const DUMMY_POINTS = 256
const DUMMY_RING_RADIUS_FACTOR = 1.1
const VORONOI_BOUND_FACTOR = 1.25
const CORE_DUMMY_RING_FACTOR = 0.85
const RELAX_ITERATIONS = 1

function _gridOf({ shape, size, points }: RelaxParams) {
	return GRID.create({ cellSize: SHAPES.MIN_STAR_DISTANCE[shape]!, extent: BOUNDS.outerRadius({ shape, size }), points })
}

function _inside({ shape, size, x, y }: InsideParams): boolean {
	const distance = Math.hypot(x, y)
	return distance <= BOUNDS.outerRadius({ shape, size }) && distance >= BOUNDS.coreRadius({ shape, size })
}

function _fill({ shape, size, rng, points, placed, accepts }: FillParams): void {
	const total = points.x.length
	const grid = _gridOf({ shape, size, points })
	for (let i = 0; i < placed; i++) GRID.insert({ grid, index: i })
	const out = new Float64Array(2)
	const maxAttempts = total * MAX_ATTEMPTS_PER_STAR
	let count = placed
	let attempts = 0
	while (count < total) {
		if (attempts++ > maxAttempts) throw new Error(`placement stalled at ${count}/${total} systems for shape ${SHAPES.IDS[shape]}`)
		SAMPLING.sample({ shape, size, rng, out })
		const x = out[0]!
		const y = out[1]!
		if (!_inside({ shape, size, x, y }) || !accepts({ x, y, count }) || GRID.near({ grid, x, y, ignore: -1 })) continue
		points.x[count] = x
		points.y[count] = y
		GRID.insert({ grid, index: count })
		count++
	}
}

function _centroid({ polygon, out }: CentroidParams): boolean {
	let area = 0
	let cx = 0
	let cy = 0
	for (let i = 0; i < polygon.length - 1; i++) {
		const x0 = polygon[i]![0]!
		const y0 = polygon[i]![1]!
		const x1 = polygon[i + 1]![0]!
		const y1 = polygon[i + 1]![1]!
		const cross = x0 * y1 - x1 * y0
		area += cross
		cx += (x0 + x1) * cross
		cy += (y0 + y1) * cross
	}
	if (Math.abs(area) < 1e-9) return false
	out[0] = cx / (3 * area)
	out[1] = cy / (3 * area)
	return true
}

function _ringPoints({ flat, start, radius }: RingPointsParams): void {
	for (let d = 0; d < DUMMY_POINTS; d++) {
		const theta = (2 * Math.PI * d) / DUMMY_POINTS
		flat[(start + d) * 2] = radius * Math.cos(theta)
		flat[(start + d) * 2 + 1] = radius * Math.sin(theta)
	}
}

function _relax({ shape, size, points }: RelaxParams): Positions {
	const n = points.x.length
	const core = BOUNDS.coreRadius({ shape, size })
	const coreDummies = core > 0 ? DUMMY_POINTS : 0
	const flat = new Float64Array((n + DUMMY_POINTS + coreDummies) * 2)
	for (let i = 0; i < n; i++) {
		flat[i * 2] = points.x[i]!
		flat[i * 2 + 1] = points.y[i]!
	}
	const maxRadius = BOUNDS.outerRadius({ shape, size })
	_ringPoints({ flat, start: n, radius: maxRadius * DUMMY_RING_RADIUS_FACTOR })
	if (coreDummies > 0) _ringPoints({ flat, start: n + DUMMY_POINTS, radius: core * CORE_DUMMY_RING_FACTOR })
	const bound = maxRadius * VORONOI_BOUND_FACTOR
	const voronoi = new Delaunay(flat).voronoi([-bound, -bound, bound, bound])

	const moved = { x: points.x.slice(), y: points.y.slice() }
	const grid = _gridOf({ shape, size, points: moved })
	for (let i = 0; i < n; i++) GRID.insert({ grid, index: i })
	const out = new Float64Array(2)
	for (let i = 0; i < n; i++) {
		const polygon = voronoi.cellPolygon(i)
		if (!polygon || !_centroid({ polygon, out })) continue
		const x = out[0]!
		const y = out[1]!
		if (!_inside({ shape, size, x, y }) || GRID.near({ grid, x, y, ignore: i })) continue
		GRID.remove({ grid, index: i })
		moved.x[i] = x
		moved.y[i] = y
		GRID.insert({ grid, index: i })
	}
	return moved
}

function _mainComponent({ points, linkDistance }: ComponentParams): Int32Array {
	const n = points.x.length
	const parent = DISJOINT_SET.create(n)
	const extent = points.x.reduce((far, x, i) => Math.max(far, Math.abs(x), Math.abs(points.y[i]!)), 0)
	const grid = GRID.create({ cellSize: linkDistance, extent, points })
	const linked: number[] = []
	for (let i = 0; i < n; i++) {
		linked.length = 0
		GRID.within({ grid, x: points.x[i]!, y: points.y[i]!, found: linked })
		for (const j of linked) DISJOINT_SET.union({ parent, a: j, b: i })
		GRID.insert({ grid, index: i })
	}
	const rootOf = Int32Array.from({ length: n }, (_, node) => DISJOINT_SET.find({ parent, node }))
	const size = new Int32Array(n)
	for (const root of rootOf) size[root]!++
	let best = rootOf[0]!
	for (const root of rootOf) if (size[root]! > size[best]!) best = root
	return Int32Array.from(rootOf.keys()).filter((node) => rootOf[node] === best)
}

function _reattachStragglers({ shape, size, rng, points }: StragglerParams): Positions {
	const linkDistance = SIZES.MAX_LANE_LENGTH * LINK_DISTANCE_MARGIN
	const main = _mainComponent({ points, linkDistance })
	const result = { x: new Float64Array(points.x.length), y: new Float64Array(points.x.length) }
	main.forEach((source, i) => {
		result.x[i] = points.x[source]!
		result.y[i] = points.y[source]!
	})
	const grid = GRID.create({ cellSize: linkDistance, extent: BOUNDS.outerRadius({ shape, size }), points: result })
	const found: number[] = []
	let indexed = 0
	const linked = ({ x, y, count }: Candidate) => {
		while (indexed < count) GRID.insert({ grid, index: indexed++ })
		found.length = 0
		GRID.within({ grid, x, y, found })
		return found.length > 0
	}
	_fill({ shape, size, rng, points: result, placed: main.length, accepts: linked })
	return result
}

function generate({ shape, size, rng }: PlacementParams): Positions {
	const total = SIZES.SYSTEMS[size]!
	let points: Positions = { x: new Float64Array(total), y: new Float64Array(total) }
	_fill({ shape, size, rng, points, placed: 0, accepts: () => true })
	for (let i = 0; i < RELAX_ITERATIONS; i++) points = _relax({ shape, size, points })
	return _reattachStragglers({ shape, size, rng, points })
}

export const PLACEMENT = { generate }
