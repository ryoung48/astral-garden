import type { CalendarDate } from "@/model/calendar/types"

const START_YEAR = 3000
const DAYS_PER_MONTH = 30
const MONTHS_PER_YEAR = 12
const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR

function date(day: number): CalendarDate {
	return {
		year: START_YEAR + Math.floor(day / DAYS_PER_YEAR),
		month: Math.floor((day % DAYS_PER_YEAR) / DAYS_PER_MONTH) + 1,
		day: (day % DAYS_PER_MONTH) + 1,
	}
}

function label(elapsed: number): string {
	const { year, month, day } = date(elapsed)
	return [year, month, day].map((part) => String(part).padStart(2, "0")).join(".")
}

export const CALENDAR = { START_YEAR, MONTHS_PER_YEAR, DAYS_PER_YEAR, label }
