import { RANDOM } from "@/shared/random"
import { LIGHT } from "@/ui/art/light"
import { TOKENS } from "@/ui/components/tokens"
import { WORKER } from "@/ui/workers/client"
import type { DustParams } from "@/ui/workers/dust/types"

const SIZE = 2048
const SPECKS_PER_SYSTEM = 85
const CLOUDS_PER_SYSTEM = 14
const CORE_STARS = 34000
const MOST_SOURCES = 5600

function draw({ positions, span, fit: systemFit }: DustParams): Promise<ImageBitmap> {
	const canvas = new OffscreenCanvas(SIZE, SIZE)
	const ctx = canvas.getContext("2d")!
	const { random } = RANDOM.create(RANDOM.seedToNumber("galaxy-dust"))
	const scale = SIZE / span
	const stride = Math.max(1, Math.ceil(positions.length / 2 / MOST_SOURCES))
	const fit = systemFit * Math.sqrt(stride)
	const specks = Math.round(SPECKS_PER_SYSTEM * fit * fit)
	const sprites = LIGHT.sprites()
	const palette = TOKENS.art.stars
	ctx.translate(0, SIZE)
	ctx.scale(1, -1)
	ctx.globalCompositeOperation = "lighter"
	for (let i = 0; i < positions.length; i += 2 * stride) {
		const x = SIZE / 2 + positions[i]! * scale
		const y = SIZE / 2 - positions[i + 1]! * scale
		const sprite = sprites[Math.floor(random() ** 1.7 * 4)]!
		for (let j = 0; j < CLOUDS_PER_SYSTEM; j++) {
			const d = (16 + random() ** 3 * 235) * fit
			ctx.globalAlpha = 0.026
			ctx.drawImage(sprite, x - d / 2 + (random() - 0.5) * 100 * fit, y - d / 2 + (random() - 0.5) * 100 * fit, d, d)
		}
		ctx.fillStyle = palette[6]!
		for (let j = 0; j < specks; j++) {
			const r = random() ** 1.5 * 137 * fit
			const angle = random() * Math.PI * 2
			const dot = 0.45 + random() ** 6 * 1.8
			ctx.globalAlpha = random() * 0.6
			ctx.fillRect(x + Math.sin(angle) * r, y + Math.cos(angle) * r, dot, dot)
		}
	}
	ctx.translate(SIZE / 2, SIZE / 2)
	ctx.rotate(-0.38)
	ctx.scale(1, 0.84)
	LIGHT.core({ ctx, scale: SIZE })
	for (let i = 0; i < CORE_STARS; i++) {
		const r = random() ** 1.8 * SIZE * 0.145
		const angle = random() * Math.PI * 2
		const dot = 0.6 + random() ** 6 * 2
		ctx.globalAlpha = (1 - r / (SIZE * 0.145)) * random() * 0.83
		ctx.fillStyle = palette[random() < 0.72 ? 4 : 5]!
		ctx.fillRect(Math.cos(angle) * r, Math.sin(angle) * r, dot, dot)
	}
	return createImageBitmap(canvas, { premultiplyAlpha: "none" })
}

WORKER.serve({ scope: self as unknown as Worker, run: draw, transfer: (bitmap) => [bitmap] })
