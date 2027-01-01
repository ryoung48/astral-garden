import type { DustParams, GlowParams, PatchParams, ScatterParams, Streak } from "@/ui/art/star-paint/types"

const tau = 2 * Math.PI

function glow({ ctx, radius, stops }: GlowParams) {
	const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius)
	for (const [at, color] of stops) gradient.addColorStop(at, color)
	ctx.fillStyle = gradient
	ctx.beginPath()
	ctx.arc(0, 0, radius, 0, tau)
	ctx.fill()
}

function patches({ ctx, random, tints, count, size, stretch, alpha }: PatchParams) {
	for (let i = 0; i < count; i++) {
		const angle = random() * tau
		const distance = Math.sqrt(random())
		const radius = size * (0.4 + random())
		const tint = tints[i % tints.length]!
		ctx.save()
		ctx.rotate(angle)
		ctx.translate(distance, 0)
		ctx.scale(Math.max(0.15, Math.sqrt(1 - distance ** 2)), 1 + random() * stretch)
		glow({
			ctx,
			radius,
			stops: [
				[0, `${tint}${alpha}`],
				[1, `${tint}00`],
			],
		})
		ctx.restore()
	}
}

function scatter({ random, color, palette, count }: ScatterParams): Streak[] {
	return Array.from({ length: count }, () => {
		const outward = random()
		const kind = random()
		const start = random() * tau
		return {
			color: kind < 0.1 ? palette.shadow : kind < 1 - outward ? palette.hot : color,
			alpha: (0.08 + 0.22 * random()) * (1 - outward ** 2),
			width: 0.02 + 0.09 * random(),
			distance: palette.inner + (palette.outer - palette.inner) * outward,
			start,
			end: start + 0.6 + 1.4 * random(),
		}
	})
}

function dustRing({ ctx, streaks, aspect, front }: DustParams) {
	ctx.save()
	ctx.beginPath()
	ctx.rect(-3, front ? 0 : -3, 6, 3)
	ctx.clip()
	ctx.scale(1, aspect)
	ctx.lineCap = "round"
	for (const { color, alpha, width, distance, start, end } of streaks) {
		ctx.strokeStyle = color
		ctx.globalAlpha = alpha
		ctx.lineWidth = width
		ctx.beginPath()
		ctx.arc(0, 0, distance, start, end)
		ctx.stroke()
	}
	ctx.restore()
}

export const STAR_PAINT = { glow, patches, scatter, dustRing }
