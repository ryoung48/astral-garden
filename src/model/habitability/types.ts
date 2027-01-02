export type Setting = {
	size: number
	air: number
	thickness: number
	hazards: number
	liquid: number
	kelvin: number
	hottest: number
	coldest: number
	gravity: number
	facesStar: boolean
	stress: number
	surge: number
	bombarded: boolean
	colliding: boolean
}

export type AirParams = Pick<Setting, "air" | "thickness">
