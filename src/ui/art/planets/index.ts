import type { LayerParams, PlanetLook, PlanetPaint, PlanetParams, Surface } from "@/ui/art/planets/types"
import { STAR_PAINT } from "@/ui/art/star-paint"
import { TOKENS } from "@/ui/components/tokens"

const PAINTS = TOKENS.system.planets satisfies Record<PlanetLook, object> as Record<PlanetLook, PlanetPaint>
const TAU = 2 * Math.PI

function _spots({ ctx, random, paint }: LayerParams): void {
	for (let i = 0; i < 120; i++) {
		const angle = random() * TAU
		const distance = Math.sqrt(random()) * 0.97
		ctx.globalAlpha = 0.1 + random() * 0.22
		ctx.fillStyle = random() < 0.6 ? paint.accent : TOKENS.system.capColor
		if (ctx.fillStyle !== paint.accent) ctx.globalAlpha *= 0.4
		ctx.beginPath()
		ctx.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, 0.03 + random() ** 3 * 0.17, 0, TAU)
		ctx.fill()
	}
}

function _blobs({ ctx, random, paint, count, size }: LayerParams & { count: number; size: number }): void {
	ctx.fillStyle = paint.accent
	for (let i = 0; i < count; i++) {
		const angle = random() * TAU
		const distance = Math.sqrt(random()) * 0.95
		const x = Math.cos(angle) * distance
		const y = Math.sin(angle) * distance
		const turn = random() * TAU
		ctx.globalAlpha = 0.85
		ctx.beginPath()
		for (let part = 0; part < 7; part++) {
			const along = (part - 3) * size * 0.45
			const reach = size * (0.35 + random() * 0.55)
			const wobble = (random() - 0.5) * size
			const at = { x: x + Math.cos(turn) * along - Math.sin(turn) * wobble, y: y + Math.sin(turn) * along + Math.cos(turn) * wobble }
			ctx.moveTo(at.x + reach, at.y)
			ctx.arc(at.x, at.y, reach, 0, TAU)
		}
		ctx.fill()
	}
}

function _wisps({ ctx, random, count, alpha }: Pick<LayerParams, "ctx" | "random"> & { count: number; alpha: number }): void {
	ctx.strokeStyle = TOKENS.system.capColor
	ctx.lineCap = "round"
	for (let i = 0; i < count; i++) {
		const y = (random() * 2 - 1) * 0.85
		const x = (random() * 2 - 1) * 0.7
		ctx.globalAlpha = alpha * (0.4 + random() * 0.6)
		ctx.lineWidth = 0.03 + random() * 0.06
		ctx.beginPath()
		ctx.ellipse(x, y - 0.1, 0.15 + random() * 0.4, 0.1, 0, 0.2, Math.PI - 0.2)
		ctx.stroke()
	}
}

function _bands({ ctx, random, paint, count, alpha }: LayerParams & { count: number; alpha: number }): void {
	for (let i = 0; i < count; i++) {
		const y = -1 + (2 * (i + random() * 0.6)) / count
		ctx.globalAlpha = alpha * (0.5 + random() * 0.5)
		ctx.strokeStyle = i % 2 ? paint.accent : TOKENS.system.capColor
		if (i % 2 === 0) ctx.globalAlpha *= 0.5
		ctx.lineWidth = (0.5 + random()) / count
		ctx.beginPath()
		ctx.ellipse(0, y - 0.12, 1.02, 0.14, 0, 0, Math.PI)
		ctx.stroke()
	}
}

const LAYERS: Record<Surface, (params: LayerParams) => void> = {
	rock: _spots,
	molten(params) {
		const { ctx, random, paint } = params
		_spots({ ...params, paint: { ...paint, accent: "#000000" } })
		ctx.globalAlpha = 1
		STAR_PAINT.patches({ ctx, random, tints: [paint.accent], count: 46, size: 0.16, stretch: 2, alpha: "c0" })
	},
	land(params) {
		_blobs({ ...params, count: 9, size: 0.24 })
		_wisps({ ...params, count: 12, alpha: 0.4 })
	},
	ocean(params) {
		_blobs({ ...params, count: 5, size: 0.1 })
		_wisps({ ...params, count: 24, alpha: 0.5 })
	},
	clouds(params) {
		_bands({ ...params, count: 9, alpha: 0.35 })
		_wisps({ ...params, count: 16, alpha: 0.25 })
	},
	locked(params) {
		const { ctx, paint, light } = params
		_spots(params)
		ctx.globalAlpha = 1
		const day = ctx.createRadialGradient(Math.cos(light) * 0.6, Math.sin(light) * 0.6, 0.2, Math.cos(light) * 0.6, Math.sin(light) * 0.6, 1.1)
		day.addColorStop(0, paint.accent)
		day.addColorStop(1, `${paint.accent}00`)
		ctx.fillStyle = day
		ctx.fillRect(-1, -1, 2, 2)
	},
	giant(params) {
		const { ctx, random, paint } = params
		_bands({ ...params, count: 13, alpha: 0.75 })
		ctx.globalAlpha = 0.7
		ctx.fillStyle = paint.accent
		ctx.beginPath()
		ctx.ellipse(random() - 0.5, 0.2 + random() * 0.3, 0.2, 0.11, 0, 0, TAU)
		ctx.fill()
	},
}

function draw({ ctx, look, random, light }: PlanetParams): void {
	const paint = PAINTS[look]
	ctx.save()
	ctx.beginPath()
	ctx.arc(0, 0, 1, 0, TAU)
	ctx.clip()
	ctx.save()
	ctx.fillStyle = paint.color
	ctx.fillRect(-1, -1, 2, 2)
	if (paint.surface !== "locked") ctx.rotate((random() - 0.5) * Math.PI * 0.6)
	LAYERS[paint.surface]({ ctx, random, paint, light })
	ctx.restore()
	const shadow = ctx.createRadialGradient(Math.cos(light) / 2, Math.sin(light) / 2, 0.25, 0, 0, 1.5)
	for (const { at, color } of TOKENS.system.planetShadow) shadow.addColorStop(at, color)
	ctx.fillStyle = shadow
	ctx.fillRect(-1, -1, 2, 2)
	ctx.restore()
}

export const PLANETS = { colorOf: (look: PlanetLook) => PAINTS[look].color, draw }
