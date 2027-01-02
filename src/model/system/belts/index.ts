import type { BeltRef } from "@/model/system/belts/types"

const SNOW_KELVIN = 170

function isIcy({ belts, belt }: BeltRef): boolean {
	return belts.ice[belt]! > Math.max(belts.metal[belt]!, belts.stone[belt]!, belts.carbon[belt]!)
}

export const BELTS = { SNOW_KELVIN, isIcy }
