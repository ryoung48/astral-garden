import { SHAPES } from "@/model/galaxy/shapes"
import { SIZES } from "@/model/galaxy/sizes"
import type { GalaxyRef } from "@/model/galaxy/types"

function coreRadius({ shape, size }: GalaxyRef): number {
	return SHAPES.CORE_RADIUS[shape]! * SIZES.RADIUS[size]!
}

function ringInner({ shape, size }: GalaxyRef): number {
	return coreRadius({ shape, size }) + SHAPES.RING_OFFSET[shape]! * SIZES.RADIUS[size]!
}

function outerRadius({ shape, size }: GalaxyRef): number {
	const width = SHAPES.RING_WIDTH[shape]!
	return width > 0 ? ringInner({ shape, size }) + width * SIZES.RADIUS[size]! : SIZES.RADIUS[size]!
}

export const BOUNDS = { coreRadius, ringInner, outerRadius }
