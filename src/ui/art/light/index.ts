import type { CoreParams } from "@/ui/art/light/types"
import { TOKENS } from "@/ui/components/tokens"

const SPRITE_SIZE = 128
const SPRITE_HALF = SPRITE_SIZE / 2

function sprites(): OffscreenCanvas[] {
	return TOKENS.art.stars.map((color) => {
		const sprite = new OffscreenCanvas(SPRITE_SIZE, SPRITE_SIZE)
		const brush = sprite.getContext("2d")!
		const glow = brush.createRadialGradient(SPRITE_HALF, SPRITE_HALF, 0, SPRITE_HALF, SPRITE_HALF, SPRITE_HALF)
		glow.addColorStop(0, color)
		glow.addColorStop(0.28, `${color}77`)
		glow.addColorStop(1, `${color}00`)
		brush.fillStyle = glow
		brush.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE)
		return sprite
	})
}

function core({ ctx, scale }: CoreParams): void {
	const light = ctx.createRadialGradient(0, 0, 0, 0, 0, scale * 0.16)
	for (const stop of TOKENS.art.core) light.addColorStop(stop.at, stop.color)
	ctx.globalAlpha = 1
	ctx.fillStyle = light
	ctx.fillRect(-scale / 2, -scale / 2, scale, scale)
}

export const LIGHT = { sprites, core }
