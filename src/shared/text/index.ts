function capitalize(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1)
}

function round(value: number): string {
	return String(Math.round(value))
}

function percent(share: number): string {
	return `${Math.round(share * 100)}%`
}

export const TEXT = { capitalize, round, percent }
