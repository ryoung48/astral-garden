export type Scale =
	| "zone"
	| "period"
	| "lock"
	| "rotation"
	| "eccentricity"
	| "tilt"
	| "size"
	| "mass"
	| "material"
	| "air"
	| "temperature"
	| "surface"
	| "quakes"
	| "life"
	| "habitability"
	| "benefit"
	| "warming"
	| "danger"
	| "source"
	| "resource"

export type Tint = { scale: Scale; at: number }

export type StatInput = { label: string; value: string; note?: string; tint?: Tint; parts?: StatInput[] }

export type Stat = StatInput & { inputs: StatInput[] }
