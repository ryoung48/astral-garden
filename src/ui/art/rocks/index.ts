import type { DrawParams, FieldParams, RockField, RockParams, SpecimenParams } from "@/ui/art/rocks/types"
import { TOKENS } from "@/ui/components/tokens"
import { ROCKS_WORKER } from "@/ui/workers/rocks"

const STYLE = TOKENS.system
const { pixels, shapes, reach, leastPx } = STYLE.rockAtlas
const MATERIALS = Object.values(STYLE.rocks)
const TAU = 2 * Math.PI
const SPECIMEN_ROCKS = 26
let pending: Promise<ImageBitmap> | null = null

function atlas(): Promise<ImageBitmap> {
	pending ??= ROCKS_WORKER.atlas({ pixels, shapes, reach, ramps: MATERIALS.map(({ ramp }) => [...ramp]), light: STYLE.surface.star })
	return pending
}

function _add({ path, random, x, y, radius }: RockParams): void {
	const corners = 6 + Math.floor(random() * 5)
	for (let corner = 0; corner < corners; corner++) {
		const angle = (TAU * corner) / corners
		const away = radius * (0.7 + random() * 0.4)
		const at = [x + Math.cos(angle) * away, y + Math.sin(angle) * away] as const
		if (corner === 0) path.moveTo(...at)
		else path.lineTo(...at)
	}
	path.closePath()
}

function _field(count: number): RockField {
	return {
		plain: MATERIALS.map(({ color }) => ({ color, path: new Path2D() })),
		count,
		x: new Float32Array(count),
		y: new Float32Array(count),
		size: new Float32Array(count),
		material: new Uint8Array(count),
		shape: new Uint8Array(count),
		flip: new Int8Array(count),
	}
}

function _material({ random, metal, stone, carbon }: FieldParams): number {
	const roll = random() * (metal + stone + carbon)
	return roll < metal ? 0 : roll < metal + stone ? 1 : 2
}

function _scatter({ params, count, place }: { params: FieldParams; count: number; place: () => { angle: number; distance: number; size: number } }): RockField {
	const { random } = params
	const field = _field(count)
	for (let rock = 0; rock < count; rock++) {
		const { angle, distance, size } = place()
		const material = _material(params)
		field.x[rock] = Math.cos(angle) * distance
		field.y[rock] = Math.sin(angle) * distance
		field.size[rock] = size
		field.material[rock] = material
		field.shape[rock] = Math.floor(random() * shapes)
		field.flip[rock] = random() < 0.5 ? -1 : 1
		_add({ path: field.plain[material]!.path, random, x: field.x[rock]!, y: field.y[rock]!, radius: size })
	}
	return field
}

function ring(params: FieldParams): RockField {
	const { random, radius } = params
	const { min, max } = STYLE.beltRock
	const place = () => ({
		angle: random() * TAU,
		distance: radius + (random() + random() - 1) * (STYLE.beltWidth / 2),
		size: min + (max - min) * random() ** 3,
	})
	return _scatter({ params, count: Math.ceil(radius * STYLE.beltRocksPerUnit), place })
}

function draw({ ctx, field, atlas: sheet, view }: DrawParams): void {
	const { a, b, c, d, e, f } = ctx.getTransform()
	if (!sheet || STYLE.beltRock.max * Math.hypot(a, b) < leastPx) {
		for (const { color, path } of field.plain) {
			ctx.fillStyle = color
			ctx.fill(path)
		}
		return
	}
	ctx.save()
	ctx.imageSmoothingQuality = "medium"
	for (let rock = 0; rock < field.count; rock++) {
		const x = field.x[rock]!
		const y = field.y[rock]!
		const size = field.size[rock]! * reach
		if (x + size < view.left || x - size > view.right || y + size < view.top || y - size > view.bottom) continue
		const away = Math.hypot(x, y) || 1
		const cos = (-x / away) * size
		const sin = (-y / away) * size
		const flip = field.flip[rock]!
		ctx.setTransform(a * cos + c * sin, b * cos + d * sin, (c * cos - a * sin) * flip, (d * cos - b * sin) * flip, a * x + c * y + e, b * x + d * y + f)
		ctx.drawImage(sheet, field.shape[rock]! * pixels, field.material[rock]! * pixels, pixels, pixels, -1, -1, 2, 2)
	}
	ctx.restore()
}

function specimen({ ctx, atlas: sheet, ...params }: SpecimenParams): void {
	const { random, radius } = params
	const sizes = Array.from({ length: SPECIMEN_ROCKS }, () => radius * (0.07 + random() ** 2 * 0.26)).sort((a, b) => a - b)
	const place = () => ({ angle: random() * TAU, distance: Math.sqrt(random()) * radius * 0.8, size: sizes.shift()! })
	const view = { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity }
	draw({ ctx, field: _scatter({ params, count: SPECIMEN_ROCKS, place }), atlas: sheet, view })
}

export const ROCKS = { atlas, ring, specimen, draw }
