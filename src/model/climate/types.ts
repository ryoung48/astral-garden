export type Sunlight = {
	luminosity: number
	mass: number
	age: number
	spectral: number
	protostar: boolean
	primordial: boolean
	irradiated: boolean
}

export type BlanketParams = { air: number; pressure: number; gravity: number }

export type BoilingParams = { chemistry: number; pressure: number }
