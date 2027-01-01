import { TEXT } from "@/shared/text"

const DAYS_PER_YEAR = 365.25
const HOURS_PER_DAY = 24
const FREEZING_KELVIN = 273.15
const LONGEST_IN_HOURS = 72
const MILLION_PER_BILLION = 1000

const unit = (suffix: string) => (value: number) => `${TEXT.figure(value)} ${suffix}`

function celsius(kelvin: number): string {
	return `${TEXT.figure(Math.round(kelvin - FREEZING_KELVIN)).replace("-", "−")} °C`
}

function years(value: number): string {
	return value < 1 ? `${TEXT.figure(value * DAYS_PER_YEAR)} days` : `${TEXT.figure(value)} years`
}

function age(billionYears: number): string {
	return billionYears < 1 ? `${TEXT.figure(billionYears * MILLION_PER_BILLION)} million years` : `${TEXT.figure(billionYears)} billion years`
}

function hours(value: number): string {
	return value < LONGEST_IN_HOURS ? `${TEXT.figure(value)} hours` : years(value / HOURS_PER_DAY / DAYS_PER_YEAR)
}

export const UNITS = {
	DAYS_PER_YEAR,
	HOURS_PER_DAY,
	hours,
	bar: unit("bar"),
	au: unit("AU"),
	km: unit("km"),
	kelvin: unit("K"),
	celsius,
	warming: (kelvin: number) => `${TEXT.signed(Math.round(kelvin))} °C`,
	meters: unit("m"),
	earths: unit("Earths"),
	suns: unit("Suns"),
	age,
	degrees: (value: number) => `${TEXT.figure(value)}°`,
	years,
}
