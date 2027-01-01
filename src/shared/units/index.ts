import { TEXT } from "@/shared/text"

const DAYS_PER_YEAR = 365.25

const unit = (suffix: string) => (value: number) => `${TEXT.figure(value)} ${suffix}`

function years(value: number): string {
	return value < 1 ? `${TEXT.figure(value * DAYS_PER_YEAR)} days` : `${TEXT.figure(value)} years`
}

export const UNITS = {
	DAYS_PER_YEAR,
	au: unit("AU"),
	km: unit("km"),
	kelvin: unit("K"),
	earths: unit("Earths"),
	suns: unit("Suns"),
	billionYears: unit("billion years"),
	degrees: (value: number) => `${TEXT.figure(value)}°`,
	years,
}
