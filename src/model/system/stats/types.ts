import type { StatInput, Tint } from "@/shared/stat/types"

export type PathParams = {
	around: string
	axis: number
	eccentricity: number
	inclination: number
	years: number
	length: (value: number) => string
	tint: Tint
	zone: StatInput[]
	setting: StatInput[]
	spin: StatInput[]
}
