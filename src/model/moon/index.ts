import type { TwinParams } from "@/model/moon/types"

const MAX_SHARE = 0.5

function isTwin({ parent, moon }: TwinParams): boolean {
	return moon.diameter > parent.diameter * MAX_SHARE
}

export const MOON = { isTwin }
