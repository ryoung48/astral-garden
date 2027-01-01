import type { DrawParams, SpriteParams } from "@/ui/art/dust-disks/types"
import { TOKENS } from "@/ui/components/tokens"

const STYLE = TOKENS.system.dustDisk
const TAU = 2 * Math.PI

function sprite({ random, lanes }: SpriteParams): HTMLCanvasElement {
	const canvas = document.createElement("canvas")
	canvas.width = STYLE.pixels
	canvas.height = STYLE.pixels
	const ctx = canvas.getContext("2d")!
	const half = STYLE.pixels / 2
	ctx.setTransform(half, 0, 0, half, half, half)
	const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
	for (const { at, color } of STYLE.stops) glow.addColorStop(at, color)
	ctx.fillStyle = glow
	ctx.fillRect(-1, -1, 2, 2)

	const { count, width, sweep, alpha, bright, dark } = STYLE.streaks
	const between = ({ min, max }: { min: number; max: number }) => min + (max - min) * random()
	ctx.globalCompositeOperation = "source-atop"
	ctx.globalAlpha = alpha
	for (let i = 0; i < count; i++) {
		const from = random() * TAU
		ctx.strokeStyle = random() < 0.5 ? bright : dark
		ctx.lineWidth = between(width)
		ctx.beginPath()
		ctx.arc(0, 0, Math.sqrt(random()), from, from + between(sweep))
		ctx.stroke()
	}

	ctx.globalCompositeOperation = "destination-out"
	for (const { at, half: reach } of lanes) {
		const inner = Math.max(0, at - reach)
		const gap = ctx.createRadialGradient(0, 0, inner, 0, 0, at + reach)
		gap.addColorStop(0, "#00000000")
		gap.addColorStop(0.5, "#000000")
		gap.addColorStop(1, "#00000000")
		ctx.globalAlpha = STYLE.lane
		ctx.fillStyle = gap
		ctx.beginPath()
		ctx.arc(0, 0, at + reach, 0, TAU)
		ctx.arc(0, 0, inner, 0, TAU, true)
		ctx.fill()
	}
	return canvas
}

function draw({ ctx, sprite: disk, radius }: DrawParams): void {
	ctx.globalAlpha = STYLE.alpha
	ctx.imageSmoothingQuality = "high"
	ctx.drawImage(disk, -radius, -radius, 2 * radius, 2 * radius)
	ctx.globalAlpha = 1
}

export const DUST_DISKS = { sprite, draw }
