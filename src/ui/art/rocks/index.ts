import type { DrawParams, FieldParams, RockField, Rocks, RocksParams, ScatterParams, SpecimenParams } from "@/ui/art/rocks/types"
import { TOKENS } from "@/ui/components/tokens"
import { ROCKS_WORKER } from "@/ui/workers/rocks"

const STYLE = TOKENS.system
const { pixels, shapes, reach } = STYLE.rockAtlas
const PATCH = STYLE.beltPatch
const TILE = { width: STYLE.beltWidth + 2 * PATCH.pad, height: PATCH.length + 2 * PATCH.pad }
const TAU = 2 * Math.PI
const SPECIMEN_ROCKS = 26
let pending: Promise<ImageBitmap> | null = null

function atlas(): Promise<ImageBitmap> {
	pending ??= ROCKS_WORKER.atlas({ pixels, shapes, reach, ramps: Object.values(STYLE.rocks).map(({ ramp }) => [...ramp]), light: STYLE.surface.star })
	return pending
}

function _material({ random, metal, stone, carbon, ice }: FieldParams): number {
	const roll = random() * (metal + stone + carbon + ice)
	return [metal, metal + stone, metal + stone + carbon].filter((upTo) => roll >= upTo).length
}

function _scatter({ params, count, place }: ScatterParams): Rocks {
	const { random } = params
	const rocks: Rocks = {
		count,
		x: new Float32Array(count),
		y: new Float32Array(count),
		size: new Float32Array(count),
		material: new Uint8Array(count),
		shape: new Uint8Array(count),
		flip: new Int8Array(count),
	}
	for (let rock = 0; rock < count; rock++) {
		const { x, y, size } = place()
		rocks.x[rock] = x
		rocks.y[rock] = y
		rocks.size[rock] = size
		rocks.material[rock] = _material(params)
		rocks.shape[rock] = Math.floor(random() * shapes)
		rocks.flip[rock] = random() < 0.5 ? -1 : 1
	}
	return rocks
}

function ring(params: FieldParams): RockField {
	const { random, radius } = params
	const { min, max } = STYLE.beltRock
	const place = () => ({
		x: (random() + random() - 1) * (STYLE.beltWidth / 2),
		y: (random() - 0.5) * PATCH.length,
		size: min + (max - min) * random() ** 4,
	})
	const count = Math.round((TAU * radius) / PATCH.length)
	return {
		radius,
		patches: Array.from({ length: PATCH.variants }, () => _scatter({ params, count: PATCH.rocks, place })),
		variant: Uint8Array.from({ length: count }, () => Math.floor(random() * PATCH.variants)),
		flip: Int8Array.from({ length: count }, () => (random() < 0.5 ? -1 : 1)),
		baked: null,
	}
}

function _rocks({ ctx, rocks, atlas: sheet, base: { a, b, c, d, e, f } }: RocksParams): void {
	ctx.imageSmoothingQuality = "medium"
	for (let rock = 0; rock < rocks.count; rock++) {
		const x = rocks.x[rock]!
		const y = rocks.y[rock]!
		const size = rocks.size[rock]! * reach
		const flip = rocks.flip[rock]!
		ctx.setTransform(-a * size, -b * size, c * size * flip, d * size * flip, a * x + c * y + e, b * x + d * y + f)
		ctx.drawImage(sheet, rocks.shape[rock]! * pixels, rocks.material[rock]! * pixels, pixels, pixels, -1, -1, 2, 2)
	}
}

function _bake(field: RockField, sheet: ImageBitmap): ImageBitmap {
	const scale = PATCH.pixelsPerUnit
	const canvas = new OffscreenCanvas(TILE.width * scale * PATCH.variants, TILE.height * scale)
	const ctx = canvas.getContext("2d")!
	for (const [index, rocks] of field.patches.entries()) {
		const base = { a: scale, b: 0, c: 0, d: scale, e: (index + 0.5) * TILE.width * scale, f: (TILE.height * scale) / 2 }
		_rocks({ ctx, rocks, atlas: sheet, base })
	}
	return canvas.transferToImageBitmap()
}

function draw({ ctx, field, atlas: sheet, view }: DrawParams): void {
	if (!sheet) return
	field.baked ??= _bake(field, sheet)
	const { a, b, c, d, e, f } = ctx.getTransform()
	const close = Math.hypot(a, b) > PATCH.pixelsPerUnit
	const count = field.variant.length
	const width = TILE.width * PATCH.pixelsPerUnit
	const height = TILE.height * PATCH.pixelsPerUnit
	const margin = Math.hypot(TILE.width, TILE.height) / 2
	ctx.save()
	ctx.imageSmoothingQuality = "medium"
	for (let patch = 0; patch < count; patch++) {
		const angle = (TAU * patch) / count
		const cos = Math.cos(angle)
		const sin = Math.sin(angle)
		const x = cos * field.radius
		const y = sin * field.radius
		if (x + margin < view.left || x - margin > view.right || y + margin < view.top || y - margin > view.bottom) continue
		const flip = field.flip[patch]!
		const variant = field.variant[patch]!
		const base = {
			a: a * cos + c * sin,
			b: b * cos + d * sin,
			c: (c * cos - a * sin) * flip,
			d: (d * cos - b * sin) * flip,
			e: a * x + c * y + e,
			f: b * x + d * y + f,
		}
		if (close) {
			_rocks({ ctx, rocks: field.patches[variant]!, atlas: sheet, base })
			continue
		}
		ctx.setTransform(base.a, base.b, base.c, base.d, base.e, base.f)
		ctx.drawImage(field.baked, variant * width, 0, width, height, -TILE.width / 2, -TILE.height / 2, TILE.width, TILE.height)
	}
	ctx.restore()
}

function specimen({ ctx, atlas: sheet, ...params }: SpecimenParams): void {
	if (!sheet) return
	const { random, radius } = params
	const sizes = Array.from({ length: SPECIMEN_ROCKS }, () => radius * (0.07 + random() ** 2 * 0.26)).sort((a, b) => a - b)
	const place = () => {
		const angle = random() * TAU
		const distance = Math.sqrt(random()) * radius * 0.8
		return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, size: sizes.shift()! }
	}
	const rocks = _scatter({ params, count: SPECIMEN_ROCKS, place })
	ctx.save()
	_rocks({ ctx, rocks, atlas: sheet, base: ctx.getTransform() })
	ctx.restore()
}

export const ROCKS = { atlas, ring, specimen, draw }
