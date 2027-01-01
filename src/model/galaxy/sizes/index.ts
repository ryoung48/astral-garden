import type { SizeId } from "@/model/galaxy/sizes/types"

const IDS: readonly SizeId[] = ["tiny", "small", "medium", "large", "huge", "vast", "immense", "colossal", "sprawling", "boundless", "endless", "infinite"]
const DEFAULT: SizeId = "huge"
const MAX_LANE_LENGTH = 50
const HUGE_SYSTEMS = 1000
const HUGE_RADIUS = 450

const SYSTEMS = Uint32Array.of(200, 400, 600, 800, HUGE_SYSTEMS, 1700, 3300, 5600, 10_000, 20_000, 50_000, 100_000)
const RADIUS = Float64Array.from(
	[200, 300, 400, 450, HUGE_RADIUS, 0, 0, 0, 0, 0, 0, 0],
	(radius, size) => radius || HUGE_RADIUS * Math.sqrt(SYSTEMS[size]! / HUGE_SYSTEMS),
)
const BLUR_SCALE = Float64Array.from(RADIUS, (radius) => Math.max(1, radius / HUGE_RADIUS))
const START_COUNT = Uint16Array.of(4, 7, 11, 14, 18, 30, 60, 100, 200, 400, 1000, 2000)
const CLUSTER_MAX = Uint16Array.of(3, 4, 6, 6, 6, 10, 20, 33, 66, 133, 333, 666)
const CLUSTER_RADIUS = Float64Array.of(90, 110, 120, 150, 150, 150, 150, 150, 150, 150, 150, 150)
const CLUSTER_SPREAD = Uint8Array.of(0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1)
const CLUSTER_DISTANCE = Float64Array.from(
	[120, 175, 250, 300, 300, 0, 0, 0, 0, 0, 0, 0],
	(distance, size) => distance || RADIUS[size]! - CLUSTER_RADIUS[size]!,
)
const CRAMPED_ALLOWED = Uint8Array.of(0, 0, 0, 0, 0, 0, 0, 0, 10, 20, 50, 100)
const HOME_MIN_SYSTEMS = Uint8Array.of(8, 5, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8)
const HOME_MAX_SYSTEMS = Uint8Array.of(15, 7, 15, 15, 15, 15, 15, 15, 15, 15, 15, 15)
const HOME_MIN_BRIDGES = Uint8Array.of(2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2)
const HOME_MAX_BRIDGES = Uint8Array.of(4, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4)
const OPEN_MIN_SYSTEMS = Uint8Array.of(4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4)
const OPEN_MAX_SYSTEMS = Uint8Array.of(10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10)
const OPEN_MIN_BRIDGES = Uint8Array.of(2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2)
const OPEN_MAX_BRIDGES = Uint8Array.of(4, 6, 2, 2, 4, 4, 4, 4, 4, 4, 4, 4)

function indexOf(id: SizeId): number {
	return IDS.indexOf(id)
}

export const SIZES = {
	IDS,
	DEFAULT,
	MAX_LANE_LENGTH,
	SYSTEMS,
	RADIUS,
	BLUR_SCALE,
	START_COUNT,
	CLUSTER_MAX,
	CLUSTER_RADIUS,
	CLUSTER_SPREAD,
	CLUSTER_DISTANCE,
	CRAMPED_ALLOWED,
	HOME_MIN_SYSTEMS,
	HOME_MAX_SYSTEMS,
	HOME_MIN_BRIDGES,
	HOME_MAX_BRIDGES,
	OPEN_MIN_SYSTEMS,
	OPEN_MAX_SYSTEMS,
	OPEN_MIN_BRIDGES,
	OPEN_MAX_BRIDGES,
	indexOf,
}
