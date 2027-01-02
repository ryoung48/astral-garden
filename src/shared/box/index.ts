import type { Box } from "@/shared/box/types"

function overlaps(a: Box, b: Box): boolean {
	return 2 * Math.abs(a.x - b.x) < a.width + b.width && 2 * Math.abs(a.y - b.y) < a.height + b.height
}

export const BOX = { overlaps }
