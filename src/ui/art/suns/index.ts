import { STAR_PAINT } from "@/ui/art/star-paint"
import type { LayerParams, SunParams } from "@/ui/art/suns/types"
import { TOKENS } from "@/ui/components/tokens"

const { suns, starTilt, sunspot, capColor } = TOKENS.system
const tau = 2 * Math.PI

function corona({ ctx, color, random, sun }: LayerParams) {
	STAR_PAINT.glow({
		ctx,
		radius: 1.5,
		stops: [
			[0, color],
			[sun.radius / 1.5, `${color}cc`],
			[0.68, `${color}3c`],
			[1, `${color}00`],
		],
	})
	for (let i = 0; i < sun.rays; i++) {
		const angle = random() * tau
		const spread = 0.02 + random() * 0.09
		const reach = sun.radius * (1.25 + random() * 0.65)
		const gradient = ctx.createRadialGradient(0, 0, sun.radius * 0.9, 0, 0, reach)
		gradient.addColorStop(0, `${color}1c`)
		gradient.addColorStop(1, `${color}00`)
		ctx.fillStyle = gradient
		ctx.beginPath()
		ctx.moveTo(0, 0)
		ctx.arc(0, 0, reach, angle - spread, angle + spread)
		ctx.closePath()
		ctx.fill()
	}
}

function flares({ ctx, color, random, sun }: LayerParams) {
	for (let i = 0; i < sun.flares; i++) {
		const width = 0.09 + random() * 0.16
		const height = width * (0.3 + random() * 0.45)
		ctx.save()
		ctx.rotate(random() * tau)
		ctx.translate(0, sun.radius * 0.985)
		ctx.beginPath()
		ctx.ellipse(0, 0, width, height, 0, 0, Math.PI)
		ctx.globalAlpha = 0.25
		ctx.fillStyle = color
		ctx.fill()
		for (const [line, tint, alpha] of [
			[0.07, sun.limb, 0.2],
			[0.04, sun.limb, 0.3],
			[0.018, color, 0.35],
		] as const) {
			ctx.globalAlpha = alpha
			ctx.lineWidth = line
			ctx.strokeStyle = tint
			ctx.stroke()
		}
		ctx.restore()
	}
}

function surface({ ctx, color, random, sun }: LayerParams) {
	ctx.save()
	ctx.scale(sun.radius, sun.radius)
	STAR_PAINT.glow({
		ctx,
		radius: 1,
		stops: [
			[0, color],
			[0.55, color],
			[1, sun.limb],
		],
	})
	ctx.beginPath()
	ctx.arc(0, 0, 1, 0, tau)
	ctx.clip()
	for (let i = 0; i < sun.bands; i++) {
		const y = -1 + (2 * (i + random())) / sun.bands
		ctx.globalAlpha = 0.25 + random() * 0.35
		ctx.strokeStyle = i % 2 ? sun.limb : color
		ctx.lineWidth = 0.06 + random() * 0.12
		ctx.beginPath()
		ctx.ellipse(0, y - 0.15, 1, 0.15, 0, 0, Math.PI)
		ctx.stroke()
	}
	ctx.globalAlpha = 1
	STAR_PAINT.patches({
		ctx,
		random,
		tints: sun.bands > 0 ? [color, sun.limb] : [capColor, sun.limb, color],
		count: sun.granules,
		size: sun.granuleSize,
		stretch: 0.8,
		alpha: "5c",
	})
	if (sun.bands === 0)
		STAR_PAINT.glow({
			ctx,
			radius: 0.8,
			stops: [
				[0, `${capColor}b0`],
				[0.5, `${capColor}50`],
				[1, `${capColor}00`],
			],
		})
	for (let i = 0; i < sun.spots; i++) {
		const x = (random() - 0.5) * 1.4
		const y = (random() < 0.5 ? -1 : 1) * (0.2 + random() * 0.35)
		const size = 0.035 + random() * 0.06
		ctx.save()
		ctx.translate(x, y)
		ctx.scale(Math.sqrt(Math.max(0.1, 1 - x ** 2 - y ** 2)), 0.8)
		STAR_PAINT.glow({
			ctx,
			radius: size,
			stops: [
				[0, `${sunspot}c0`],
				[0.35, `${sunspot}90`],
				[0.6, `${sun.limb}88`],
				[1, `${sun.limb}00`],
			],
		})
		ctx.restore()
	}
	ctx.restore()
}

function draw({ ctx, look, color, random }: SunParams) {
	const sun = suns[look]
	const layer = { ctx, color, random, sun }
	ctx.save()
	ctx.rotate(starTilt.base + random() * starTilt.spread)
	corona(layer)
	flares(layer)
	surface(layer)
	ctx.restore()
}

export const SUNS = { draw }
