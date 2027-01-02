import type { Span, SplitParams } from "@/shared/span/types"

function split({ total, size }: SplitParams): Span[] {
	return Array.from({ length: Math.ceil(total / size) }, (_, index) => ({ first: index * size, count: Math.min(size, total - index * size) }))
}

function numbers({ first, count }: Span): Int32Array {
	return Int32Array.from({ length: count }, (_, step) => first + step)
}

export const SPAN = { split, numbers }
