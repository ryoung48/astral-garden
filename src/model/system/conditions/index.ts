import { CLIMATE } from "@/model/climate"
import { PLANET } from "@/model/planet"
import type { BlanketOfParams, SeismicOfParams } from "@/model/system/conditions/types"

const HOTTEST_TIDE = 1500

function seismicOf({ worlds, row }: SeismicOfParams): number {
	return worlds.heat[row]! + Math.min(HOTTEST_TIDE, worlds.surge[row]!)
}

function blanketOf({ worlds, row, luminosity }: BlanketOfParams): number {
	if (luminosity > 0 || worlds.kind[row] === PLANET.JOVIAN) return 1
	const gravity = PLANET.gravity({ mass: worlds.mass[row]!, diameter: worlds.diameter[row]! })
	return CLIMATE.blanket({ air: worlds.air[row]!, pressure: worlds.pressure[row]!, gravity })
}

export const CONDITIONS = { seismicOf, blanketOf }
