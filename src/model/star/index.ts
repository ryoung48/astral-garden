import type { StarRef } from "@/model/star/types"

const PRIMARY = 0
const NO_PARENT = -1

const PROTOSTAR_AGE = 0.01
const PROTOSTAR_MAX_MASS = 8
const PRIMORDIAL_AGE = 0.1

function isProtostar({ stars, star }: StarRef): boolean {
	return stars.age[star]! < PROTOSTAR_AGE && stars.mass[star]! < PROTOSTAR_MAX_MASS
}

function isPrimordial({ stars, star }: StarRef): boolean {
	return stars.age[star]! < PRIMORDIAL_AGE && !isProtostar({ stars, star })
}

export const STAR = { PRIMARY, NO_PARENT, isProtostar, isPrimordial }
