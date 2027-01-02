import { RINGS } from "@/model/rings"
import type { Rings } from "@/model/rings/types"
import { RANDOM } from "@/shared/random"
import type { CreateParams, DrawParams, RingArt, SpriteParams } from "@/ui/art/rings/types"
import { RING_TOKENS } from "@/ui/components/planet-tokens"
import { TOKENS } from "@/ui/components/tokens"
import { GLOBE } from "@/ui/workers/surfaces/globe"

const STYLE = TOKENS.system.rings
const TAU = 2 * Math.PI

function _rgba(color: string, alpha: number): string {
	return `${color}${Math.round(255 * Math.max(0, Math.min(1, alpha)))
		.toString(16)
		.padStart(2, "0")}`
}

function _lanes({ rings, seed }: { rings: Rings; seed: number }): { at: number; color: string }[] {
	const rng = RANDOM.create(seed)
	const shades = RING_TOKENS[RINGS.TINTS[rings.tint]!]
	const count = rings.tier !== RINGS.MINOR ? STYLE.lanes.complex : STYLE.lanes.minor
	const gap = rings.tier === RINGS.COMPLEX ? rng.uniform(STYLE.gap.at) : Number.POSITIVE_INFINITY
	const inner = rings.inner / rings.outer
	return Array.from({ length: count }, (_, lane) => {
		const share = lane / (count - 1)
		const edge = lane === 0 || lane === count - 1 || Math.abs(share - gap) < STYLE.gap.half
		const rise = STYLE.faintest + (1 - STYLE.faintest) * Math.sin(Math.PI * Math.min(1, share * 0.9 + 0.18))
		const strength = edge ? 0 : rings.opacity * STYLE.strength * rise * rng.uniform(STYLE.grain)
		return { at: inner + (1 - inner) * share, color: _rgba(shades[rng.randint({ min: 0, max: shades.length - 1 })]!, strength) }
	})
}

function _sprite({ rings, surface, shadow, lit }: SpriteParams): HTMLCanvasElement {
	const sprite = document.createElement("canvas")
	sprite.width = STYLE.pixels
	sprite.height = STYLE.pixels
	const ctx = sprite.getContext("2d")!
	const half = STYLE.pixels / 2
	ctx.setTransform(half / rings.outer, 0, 0, half / rings.outer, half, half)
	const paint = ctx.createRadialGradient(0, 0, 0, 0, 0, rings.outer)
	for (const { at, color } of _lanes({ rings, seed: surface.seed })) paint.addColorStop(at, color)
	ctx.beginPath()
	ctx.arc(0, 0, rings.outer, 0, TAU)
	ctx.arc(0, 0, rings.inner, 0, TAU, true)
	ctx.fillStyle = paint
	ctx.fill()
	ctx.globalCompositeOperation = "source-atop"
	if (!lit) {
		ctx.fillStyle = STYLE.unlit
		ctx.fillRect(-rings.outer, -rings.outer, 2 * rings.outer, 2 * rings.outer)
	}
	if (surface.sunlight < 1) {
		ctx.fillStyle = _rgba(STYLE.night, 1 - surface.sunlight)
		ctx.fillRect(-rings.outer, -rings.outer, 2 * rings.outer, 2 * rings.outer)
	}
	ctx.rotate(shadow.angle)
	ctx.fillStyle = STYLE.shadow.color
	for (const width of STYLE.shadow.widths) {
		ctx.beginPath()
		ctx.ellipse(0, 0, shadow.length, width, 0, -Math.PI / 2, Math.PI / 2)
		ctx.fill()
	}
	return sprite
}

function create({ rings, surface }: CreateParams): RingArt {
	const star = GLOBE.star(surface)
	const pole = GLOBE.pole({ ...surface, star })
	const across = GLOBE.unit(GLOBE.cross(pole, [0, 0, 1]))
	const toward = GLOBE.cross(pole, across)
	const height = GLOBE.dot(star, pole)
	const shadow = { angle: Math.atan2(-GLOBE.dot(star, toward), -GLOBE.dot(star, across)), length: 1 / Math.max(STYLE.shadow.least, Math.abs(height)) }
	return {
		sprite: _sprite({ rings, surface, shadow, lit: height * pole[2] >= 0 }),
		outer: rings.outer,
		across: [across[0], across[1]],
		toward: [toward[0], toward[1]],
		nearSide: toward[2] > 0 ? 1 : -1,
	}
}

function _paint({ ctx, art: { sprite, outer, across, toward } }: DrawParams): void {
	ctx.transform(...across, ...toward, 0, 0)
	ctx.imageSmoothingQuality = "high"
	ctx.drawImage(sprite, -outer, -outer, 2 * outer, 2 * outer)
}

function behind({ ctx, art }: DrawParams): void {
	ctx.save()
	_paint({ ctx, art })
	ctx.restore()
}

function inFront({ ctx, art }: DrawParams): void {
	const { outer, across, toward, nearSide } = art
	ctx.save()
	ctx.beginPath()
	ctx.arc(0, 0, 1, 0, TAU)
	ctx.clip()
	const near = new Path2D()
	near.addPath(_half({ outer, nearSide }), new DOMMatrix([...across, ...toward, 0, 0]))
	ctx.clip(near)
	_paint({ ctx, art })
	ctx.restore()
}

function _half({ outer, nearSide }: Pick<RingArt, "outer" | "nearSide">): Path2D {
	const path = new Path2D()
	path.rect(-outer, nearSide > 0 ? 0 : -outer, 2 * outer, outer)
	return path
}

export const RING_ART = { create, behind, inFront }
