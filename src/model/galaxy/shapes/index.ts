import type { ArmAngleParams, ShapeId } from "@/model/galaxy/shapes/types"

const IDS: readonly ShapeId[] = ["spiral_2", "spiral_3", "spiral_4", "spiral_6", "elliptical", "ring", "bar", "cartwheel", "spoked", "starburst"]

const CORE_RADIUS = Float64Array.of(0.3, 0.3, 0.3, 0.25, 0.25, 0.2, 0.22, 0.3, 0.2, 0.25)
const MIN_STAR_DISTANCE = Float64Array.of(10, 10, 10, 10, 10, 10, 10, 7, 8, 8.5)
const ARM_COUNT = Uint8Array.of(2, 3, 4, 6, 0, 0, 2, 3, 7, 3)
const ARM_WINDING = Float64Array.of(1.1, 0.85, 0.7, 0.5, 0, 0, 0.3, 1.02, 0, 0.6)
const ARM_WIDTH = Float64Array.of(80, 60, 40, 20, 0, 0, 100, 45, 22, 35)
const ARM_FUZZ = Float64Array.of(25, 15, 10, 7, 0, 0, 30, 20, 10, 12)
const ARM_SEPARATION = Float64Array.of(180, 120, 90, 60, 0, 0, 180, 120, 51.4, 80)
const RING_WIDTH = Float64Array.of(0, 0, 0, 0, 0, 0.5, 0, 0.5, 0, 0)
const RING_OFFSET = Float64Array.of(0, 0, 0, 0, 0, 0.4, 0, 0.32, 0, 0)
const START_IDEAL_SQUARED = Float64Array.of(5625, 5625, 5625, 5625, 5625, 5625, 5625, 3600, 4225, 4225)
const START_MIN_SQUARED = Float64Array.of(2500, 2500, 2500, 2500, 2500, 2500, 2500, 1600, 2025, 2025)

const WINDING_SCALE = 1.1

function armAngle({ shape, arm, share, jitter }: ArmAngleParams): number {
	return (arm * ARM_SEPARATION[shape]! + ARM_WINDING[shape]! * WINDING_SCALE * share * 360 + jitter) * (Math.PI / 180)
}

function indexOf(id: ShapeId): number {
	return IDS.indexOf(id)
}

export const SHAPES = {
	IDS,
	CORE_RADIUS,
	MIN_STAR_DISTANCE,
	ARM_COUNT,
	ARM_WINDING,
	ARM_WIDTH,
	ARM_FUZZ,
	ARM_SEPARATION,
	RING_WIDTH,
	RING_OFFSET,
	START_IDEAL_SQUARED,
	START_MIN_SQUARED,
	indexOf,
	armAngle,
}
