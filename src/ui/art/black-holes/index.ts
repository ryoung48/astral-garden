import type { BlackHoleParams } from "@/ui/art/black-holes/types"
import { STAR_PAINT } from "@/ui/art/star-paint"
import { TOKENS } from "@/ui/components/tokens"

const { blackHole, starTilt, capColor } = TOKENS.system
const tau = 2 * Math.PI

function draw({ ctx, random }: BlackHoleParams) {
	const { radius, color, streaks, disc, halo } = blackHole
	const ring = STAR_PAINT.scatter({
		random,
		color,
		palette: disc,
		count: streaks,
	})
	const lensed = STAR_PAINT.scatter({
		random,
		color,
		palette: halo,
		count: streaks / 2,
	})
	ctx.save()
	STAR_PAINT.glow({
		ctx,
		radius: 1.5,
		stops: [
			[0, `${color}66`],
			[0.5, `${color}33`],
			[1, `${color}00`],
		],
	})
	ctx.rotate(starTilt.base + random() * starTilt.spread)
	STAR_PAINT.dustRing({ ctx, streaks: ring, aspect: disc.aspect, front: false })
	for (const front of [false, true]) STAR_PAINT.dustRing({ ctx, streaks: lensed, aspect: halo.aspect, front })
	ctx.fillStyle = "black"
	ctx.beginPath()
	ctx.arc(0, 0, radius, 0, tau)
	ctx.fill()
	for (const [width, alpha] of [
		[0.12, 0.25],
		[0.06, 0.45],
		[0.025, 1],
	] as const) {
		ctx.globalAlpha = alpha
		ctx.lineWidth = width
		ctx.strokeStyle = width < 0.05 ? capColor : disc.hot
		ctx.stroke()
	}
	ctx.globalAlpha = 1
	STAR_PAINT.dustRing({ ctx, streaks: ring, aspect: disc.aspect, front: true })
	ctx.restore()
}

export const BLACK_HOLES = { draw }
