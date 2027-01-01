import type { StatInput, Tint } from "@/shared/stat/types"

export type PathParams = {
	around: string
	axis: number
	eccentricity: number
	inclination: number
	years: number
	mass: string
	length: (value: number) => string
	tint: Tint
	setting: StatInput[]
	spin: StatInput[]
}
