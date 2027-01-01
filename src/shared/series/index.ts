import type { SeriesParams } from "@/shared/series/types"

function at({ values, position }: SeriesParams): number {
	const low = Math.max(0, Math.min(values.length - 2, Math.floor(position)))
	return values[low]! + (values[low + 1]! - values[low]!) * (position - low)
}

export const SERIES = { at }
