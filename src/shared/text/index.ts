import type { CountParams } from "@/shared/text/types"

const WHOLE = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 })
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

function figure(value: number): string {
	return Math.abs(value) >= 1000 ? WHOLE.format(value) : String(Number(value.toPrecision(3)))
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
