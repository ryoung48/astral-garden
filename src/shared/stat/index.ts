import type { FoldParams, Stat, StatInput } from "@/shared/stat/types"

const _line = ({ label, value }: StatInput) => `${label}: ${value}`

function fold({ stat, related }: FoldParams): Stat {
	const shown = new Set([stat, ...related].map(_line))
	const unseen = (inputs: StatInput[]) =>
		inputs.filter((input) => {
			const line = _line(input)
			if (shown.has(line)) return false
			shown.add(line)
			return true
		})
	return { ...stat, inputs: unseen(stat.inputs), related: related.map((other) => ({ ...other, inputs: unseen(other.inputs) })) }
}

export const STAT = { fold }
