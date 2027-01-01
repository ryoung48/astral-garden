export type Year = { celsius: Float64Array; rain: Float64Array; demand: Float64Array; light: Float64Array; length: number; boils: number }

export type SeaYear = Pick<Year, "celsius" | "light" | "length">

export type GrowthCurve = { base: number; best: number; fading: number; top: number }

export type MonthsParams = { months: Float64Array; length: number; curve: GrowthCurve }

export type TotalParams = { growth: Float64Array; pauses: Float64Array }

export type WordParams = { kelvin: number; hottest: number; coldest: number }
