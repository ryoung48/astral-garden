import type { CountParams } from "@/shared/text/types"

const WHOLE = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 })
const MOST_GROUPED = 1e15
const ROMAN_VALUES = Uint8Array.of(50, 40, 10, 9, 5, 4, 1)
const ROMAN_DIGITS = ["L", "XL", "X", "IX", "V", "IV", "I"]

function capitalize(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1)
}

function round(value: number): string {
	return String(Math.round(value))
}

function percent(share: number): string {
	return `${Math.round(share * 100)}%`
}

// Intl is slow enough to be felt when a whole system is described.
function _grouped(whole: number): string {
	return whole < 1000 ? String(whole) : `${_grouped(Math.floor(whole / 1000))},${String(whole % 1000).padStart(3, "0")}`
}

function figure(value: number): string {
	if (!(Math.abs(value) >= 1000)) return String(Number(value.toPrecision(3)))
	if (Math.abs(value) >= MOST_GROUPED) return WHOLE.format(value)
	return `${value < 0 ? "-" : ""}${_grouped(Math.round(Math.abs(value)))}`
}

function count({ count: total, one, many }: CountParams): string {
	return `${total} ${total === 1 ? one : many}`
}

function signed(value: number): string {
	return value < 0 ? `− ${figure(-value)}` : `+ ${figure(value)}`
}

function roman(value: number): string {
	let left = value
	let text = ""
	for (let i = 0; i < ROMAN_VALUES.length; i++) {
		for (; left >= ROMAN_VALUES[i]!; left -= ROMAN_VALUES[i]!) text += ROMAN_DIGITS[i]
	}
	return text
}

export const TEXT = { capitalize, round, percent, figure, count, signed, roman }
