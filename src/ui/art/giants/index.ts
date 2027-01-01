import { PLANET } from "@/model/planet"
import type { World } from "@/model/system/entities/types"
import { TOKENS } from "@/ui/components/tokens"
import type { GiantParams } from "@/ui/workers/giants/types"

const COLORS = TOKENS.system.giants
const TAU = 2 * Math.PI

function is({ type }: World): boolean {
	return PLANET.TYPES[type] === "jovian"
}

function faceOf({ diameter, mass }: World): GiantParams {
	return { variant: Math.floor(diameter) % COLORS.length, spin: (mass % 1) * TAU }
}

function colorOf(world: World): string {
	return COLORS[faceOf(world).variant]!
}

export const GIANTS = { is, faceOf, colorOf }
