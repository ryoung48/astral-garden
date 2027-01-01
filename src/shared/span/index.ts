import type { Span, SplitParams } from "@/shared/span/types"

function split({ total, size }: SplitParams): Span[] {
	return Array.from({ length: Math.ceil(total / size) }, (_, index) => ({ first: index * size, count: Math.min(size, total - index * size) }))
}

export const SPAN = { split }
