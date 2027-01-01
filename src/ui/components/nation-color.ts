import { TOKENS } from "@/ui/components/tokens"

const { hueStart, hueStep, saturation, lightness } = TOKENS.map.nation

function css(nation: number): string {
	const hue = Math.round(((hueStart + nation * hueStep) % 1) * 360)
	return `hsl(${hue}, ${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%)`
}

export const NATION_COLOR = { css }
