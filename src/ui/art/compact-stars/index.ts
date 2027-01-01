import type { BeamParams, CompactLook, CompactStarParams, CoreParams, FieldParams, WispParams } from "@/ui/art/compact-stars/types"
import { STAR_PAINT } from "@/ui/art/star-paint"
import { TOKENS } from "@/ui/components/tokens"

const { compactStars, starTilt, crust, dust, capColor } = TOKENS.system
const tau = 2 * Math.PI
const strokes = [
	[0.13, 0.07],
	[0.08, 0.1],
	[0.045, 0.18],
	[0.018, 0.6],
] as const

function has(look: string): look is CompactLook {
	return look in compactStars
}

function core({ ctx, color, radius, random }: CoreParams) {
	ctx.save()
	ctx.scale(radius, radius)
	STAR_PAINT.glow({
		ctx,
		radius: 1,
		stops: [
			[0, capColor],
			[0.45, capColor],
			[0.85, color],
			[1, color],
		],
	})
	ctx.beginPath()
	ctx.arc(0, 0, 1, 0, tau)
	ctx.clip()
	STAR_PAINT.patches({
		ctx,
		random,
		tints: [capColor, color, color],
		count: crust.patches,
		size: crust.patchRadius,
		stretch: crust.stretch,
		alpha: crust.patchAlpha,
	})
	for (const pole of [-1, 1]) {
		ctx.save()
		ctx.translate(0, pole * 0.86)
		ctx.scale(1, 0.45)
		STAR_PAINT.glow({
			ctx,
			radius: 0.5,
			stops: [
				[0, capColor],
				[0.4, `${capColor}cc`],
				[1, `${capColor}00`],
			],
		})
		ctx.restore()
	}
	ctx.restore()
}

function field({ ctx, color, loops, core }: FieldParams) {
	for (const [i, loop] of loops.entries())
		for (const side of [-1, 1]) {
			ctx.beginPath()
			const foot = Math.asin(Math.sqrt(core / loop / 2))
			for (let step = 0; step <= 40; step++) {
				const angle = foot + ((Math.PI - 2 * foot) * step) / 40
				const distance = loop * Math.sin(angle) ** 2
				ctx.lineTo(side * distance * Math.sin(angle), distance * Math.cos(angle))
			}
			for (const [width, alpha] of strokes) {
				ctx.globalAlpha = alpha / (1 + i)
				ctx.lineWidth = width
				ctx.strokeStyle = color
				ctx.stroke()
			}
		}
	ctx.globalAlpha = 1
}

function beams({ ctx, color, reach }: BeamParams) {
	const layers = 14
	for (const pole of [-1, 1])
		for (let layer = 0; layer < layers; layer++) {
			const inner = layer / (layers - 1)
			const spread = 0.34 * (1 - inner) + 0.03
			const tint = inner > 0.7 ? capColor : color
			const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, reach * (0.8 + 0.2 * inner))
			gradient.addColorStop(0, `${tint}50`)
			gradient.addColorStop(0.3, `${tint}30`)
			gradient.addColorStop(0.65, `${tint}14`)
			gradient.addColorStop(1, `${tint}00`)
			ctx.fillStyle = gradient
			ctx.beginPath()
			ctx.moveTo(0, 0)
			ctx.arc(0, 0, reach, (pole * Math.PI) / 2 - spread / 2, (pole * Math.PI) / 2 + spread / 2)
			ctx.closePath()
			ctx.fill()
		}
}

function wisps({ ctx, color, wisps, front }: WispParams) {
	for (const [i, wisp] of wisps.entries()) {
		const depth = wisp * 0.3
		const shade = ctx.createLinearGradient(0, -depth, 0, depth)
		shade.addColorStop(0, `${color}40`)
		shade.addColorStop(1, color)
		ctx.strokeStyle = shade
		for (const [width, alpha] of strokes) {
			ctx.globalAlpha = alpha / (1 + i * 0.7)
			ctx.lineWidth = width
			ctx.beginPath()
			ctx.ellipse(0, 0, wisp, depth, 0, front ? 0 : Math.PI, front ? Math.PI : tau)
			ctx.stroke()
		}
	}
	ctx.globalAlpha = 1
}

function draw({ ctx, look, color, random }: CompactStarParams) {
	const { radius, loops, wisps: rings, beam, streaks } = compactStars[look]
	const cloud = STAR_PAINT.scatter({
		random,
		color,
		palette: dust,
		count: streaks,
	})
	const heart = streaks > 0 ? dust.hot : color
	ctx.save()
	STAR_PAINT.glow({
		ctx,
		radius: 1.5,
		stops: [
			[0, `${color}cc`],
			[radius / 1.5, `${color}88`],
			[0.65, `${color}22`],
			[1, `${color}00`],
		],
	})
	ctx.rotate(starTilt.base + random() * starTilt.spread)
	field({ ctx, color, loops, core: radius })
	wisps({ ctx, color, wisps: rings, front: false })
	STAR_PAINT.dustRing({
		ctx,
		streaks: cloud,
		aspect: dust.aspect,
		front: false,
	})
	if (beam > 0) beams({ ctx, color, reach: beam })
	STAR_PAINT.glow({
		ctx,
		radius: radius * 1.6,
		stops: [
			[0.5, `${capColor}cc`],
			[0.7, `${heart}99`],
			[1, `${heart}00`],
		],
	})
	core({ ctx, color: heart, radius, random })
	wisps({ ctx, color, wisps: rings, front: true })
	STAR_PAINT.dustRing({ ctx, streaks: cloud, aspect: dust.aspect, front: true })
	ctx.restore()
}

export const COMPACT_STARS = { has, draw }
