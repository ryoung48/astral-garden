import type { StatInput } from "@/shared/stat/types"

export type PathParams = {
	around: string
	axis: number
	eccentricity: number
	inclination: number
	years: number
	mass: string
	length: (value: number) => string
	setting: StatInput[]
}
