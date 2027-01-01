import { SHAPES } from "@/model/galaxy/shapes"
import { RANDOM } from "@/shared/random"
import { LIGHT } from "@/ui/art/light"
import { TOKENS } from "@/ui/components/tokens"
import { WORKER } from "@/ui/workers/client"
import type { PreviewParams } from "@/ui/workers/preview/types"

const COMPACT_SIZE = 112
const FULL_SIZE = 1700
const COMPACT_STARS = 2200
const FULL_STARS = 100000
const DUST_SHARE = 0.11
const TAU = Math.PI * 2

function draw({ shape: id, seed, compact }: PreviewParams): ImageBitmap {
	const size = compact ? COMPACT_SIZE : FULL_SIZE
	const canvas = new OffscreenCanvas(size, size)
	const ctx = canvas.getContext("2d")!
	const { random } = RANDOM.create(RANDOM.seedToNumber(seed || "star-narratives"))
	const shape = SHAPES.indexOf(id)
	const arms = SHAPES.ARM_COUNT[shape] || 1
	const ringWidth = SHAPES.RING_WIDTH[shape]!
	const ring = ringWidth > 0
	const ringInner = ring ? SHAPES.CORE_RADIUS[shape]! + SHAPES.RING_OFFSET[shape]! : 0
	const ringOuter = ring ? ringInner + ringWidth : 1
	const spiral = id.startsWith("spiral")
	const burst = id === "starburst"
	const noise = () => random() + random() + random() + random() - 2
	const palette = TOKENS.art.stars
	ctx.translate(size / 2, size / 2)
	ctx.scale(size / 2, size / 2)
	ctx.rotate(compact ? -0.45 : -0.38)
	ctx.scale(1, compact ? -0.85 : -0.69)
	ctx.globalCompositeOperation = "lighter"
	const sprites = LIGHT.sprites()
	const count = compact ? COMPACT_STARS : FULL_STARS
	for (let i = 0; i < count; i++) {
		const dust = i < count * DUST_SHARE
		const r = ring ? ((ringInner + random() * ringWidth) / ringOuter) * 0.93 : random() ** 0.82 * 0.93
		let a = (Math.floor(random() * arms) * TAU) / arms
		if (spiral) a += 6.4 * Math.log(1 + 1.65 * r) - 1.75
		if (burst) a = SHAPES.armAngle({ shape, arm: Math.floor(random() * arms), share: r / 0.93, jitter: (random() - 0.5) * SHAPES.ARM_WIDTH[shape]! })
		if (id === "bar") a += Math.max(0, r - 0.46) * 5
		if (ring && SHAPES.ARM_COUNT[shape]! > 0)
			a += (SHAPES.ARM_WINDING[shape]! * (r / 0.93) * ringOuter + ((random() - 0.5) * SHAPES.ARM_WIDTH[shape]!) / 360) * TAU
		if (id === "ring" || id === "elliptical" || random() < (burst ? 0.07 : 0.25)) a = random() * TAU
		const spread = (0.052 + 0.1 * r) * (random() < 0.78 ? 0.66 : 1.9) * (burst ? 0.5 : 1)
		const x = r * Math.cos(a) + noise() * spread
		const y = (r * Math.sin(a) + noise() * spread) * (id === "elliptical" ? 0.65 : 1)
		const warm = r < 0.24 && random() > r * 4
		const color = warm ? (random() < 0.72 ? 4 : 5) : Math.floor(random() ** 1.7 * 4)
		if (dust) {
			const radius = (compact ? 0.13 : 0.085) * (0.25 + random())
			ctx.globalAlpha = compact ? 0.11 : 0.012
			ctx.drawImage(sprites[color]!, x - radius, y - radius, radius * 2, radius * 2)
			continue
		}
		const bright = random() ** 8
		const dot = compact ? 0.011 + bright * 0.021 : 0.00085 + bright * 0.0026
		ctx.fillStyle = palette[bright > 0.72 ? 6 : color]!
		ctx.globalAlpha = (compact ? 0.5 : 0.28) * (0.3 + bright) * Math.min(1, (1 - r) * 4)
		ctx.fillRect(x, y, dot, dot)
		if (!compact && bright > 0.955) {
			const radius = 0.009 + random() ** 6 * 0.016
			ctx.globalAlpha = 0.58
			ctx.drawImage(sprites[color]!, x - radius, y - radius, radius * 2, radius * 2)
			ctx.fillStyle = TOKENS.art.glint
			ctx.fillRect(x - 0.0015, y - 0.002, 0.003, 0.004)
		}
	}
	ctx.globalCompositeOperation = "source-over"
	LIGHT.core({ ctx, scale: 2.4 })
	return canvas.transferToImageBitmap()
}

WORKER.serve({ scope: self as unknown as Worker, run: draw, transfer: (bitmap) => [bitmap] })
