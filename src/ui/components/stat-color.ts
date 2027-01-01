import type { Tint } from "@/shared/stat/types"
import { STAT_TOKENS } from "@/ui/components/stat-tokens"

const { neutral, levels, steps, signs, ramps } = STAT_TOKENS

function css({ scale, at }: Tint): string {
	if (scale in levels) {
		const colors = levels[scale as keyof typeof levels]
		return colors[Math.min(at, colors.length - 1)]!
	}
	if (scale in steps) {
		const { from, colors } = steps[scale as keyof typeof steps]
		return colors[from.filter((least) => at >= least).length]!
	}
	if (scale in signs) {
		const { positive, negative } = signs[scale as keyof typeof signs]
		return at > 0 ? positive : at < 0 ? negative : neutral
	}
	const { least, decades, hue, saturation, lightness } = ramps[scale as keyof typeof ramps]
	const share = Math.max(0, Math.min(1, Math.log10(Math.max(at, least) / least) / decades))
	const between = ([start, end]: readonly [number, number]) => start + (end - start) * share
	return `hsl(${between(hue)} ${saturation}% ${between(lightness)}%)`
}

export const STAT_COLOR = { neutral, css }
