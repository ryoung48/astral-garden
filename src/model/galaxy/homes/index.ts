import { BOUNDS } from "@/model/galaxy/bounds"
import type { Clusters, HomesParams, NearestParams, PickParams } from "@/model/galaxy/homes/types"
import { GRID } from "@/model/galaxy/placement/grid"
import { SHAPES } from "@/model/galaxy/shapes"
import { SIZES } from "@/model/galaxy/sizes"

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const CORE_SHARE = 0.12

function _clusters({ shape, size, points }: HomesParams): Clusters {
	const count = Math.min(SIZES.CLUSTER_MAX[size]!, SIZES.START_COUNT[size]!)
	const spread = SIZES.CLUSTER_SPREAD[size] === 1
	const reach = SIZES.CLUSTER_RADIUS[size]!
	const offset = new Int32Array(count + 1)
	const members: number[] = []
	const grid = GRID.create({ cellSize: reach, extent: BOUNDS.outerRadius({ shape, size }), points })
	for (let system = 0; system < points.x.length; system++) GRID.insert({ grid, index: system })
	const found: number[] = []
	for (let cluster = 0; cluster < count; cluster++) {
		const angle = spread ? cluster * GOLDEN_ANGLE : (2 * Math.PI * cluster) / count
		const distance = SIZES.CLUSTER_DISTANCE[size]! * (spread ? Math.sqrt(CORE_SHARE + ((1 - CORE_SHARE) * (cluster + 0.5)) / count) : 1)
		found.length = 0
		GRID.within({ grid, x: distance * Math.cos(angle), y: distance * Math.sin(angle), found })
		for (const system of found.sort((a, b) => a - b)) members.push(system)
		offset[cluster + 1] = members.length
	}
	return { offset, members: Int32Array.from(members) }
}

function _nearest({ points, system, homes }: NearestParams): number {
	let nearest = Number.POSITIVE_INFINITY
	for (const home of homes) nearest = Math.min(nearest, Math.hypot(points.x[home]! - points.x[system]!, points.y[home]! - points.y[system]!))
	return nearest
}

function _pick({ shape, points, rng, members, taken, isHome }: PickParams): number {
	const open = members.filter((system) => !GRID.near({ grid: taken, x: points.x[system]!, y: points.y[system]!, ignore: -1 }))
	if (open.length === 0) return -1
	const settled = members.filter((system) => isHome[system] === 1)
	if (settled.length === 0) return rng.choice(open)
	const ideal = Math.sqrt(SHAPES.START_IDEAL_SQUARED[shape]!)
	const miss = (system: number) => Math.abs(_nearest({ points, system, homes: settled }) - ideal)
	return open.reduce((best, system) => (miss(system) < miss(best) ? system : best))
}

function select(params: HomesParams): Int32Array | null {
	const { shape, size, points, rng } = params
	const { offset, members } = _clusters(params)
	const homes = new Int32Array(SIZES.START_COUNT[size]!)
	const isHome = new Uint8Array(points.x.length)
	const taken = GRID.create({ cellSize: Math.sqrt(SHAPES.START_MIN_SQUARED[shape]!), extent: BOUNDS.outerRadius({ shape, size }), points })
	let placed = 0
	let open = Int32Array.from({ length: offset.length - 1 }, (_, cluster) => cluster)
	while (placed < homes.length) {
		if (open.length === 0) return null
		open = rng.shuffle(open).filter((cluster) => {
			if (placed === homes.length) return true
			const home = _pick({ ...params, members: members.subarray(offset[cluster], offset[cluster + 1]), taken, isHome })
			if (home < 0) return false
			homes[placed++] = home
			isHome[home] = 1
			GRID.insert({ grid: taken, index: home })
			return true
		})
	}
	return rng.shuffle(homes)
}

export const HOMES = { select }
