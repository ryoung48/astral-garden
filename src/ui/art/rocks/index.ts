import type { DrawParams, FieldParams, RockField, RockParams } from "@/ui/art/rocks/types"
import { TOKENS } from "@/ui/components/tokens"

const STYLE = TOKENS.system
const TAU = 2 * Math.PI
const SPECIMEN_ROCKS = 22

function _add({ path, random, x, y, radius }: RockParams): void {
	const corners = 6 + Math.floor(random() * 5)
	for (let corner = 0; corner < corners; corner++) {
		const angle = (TAU * corner) / corners
		const reach = radius * (0.7 + random() * 0.4)
		const at = [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach] as const
		if (corner === 0) path.moveTo(...at)
		else path.lineTo(...at)
	}
	path.closePath()
}

function _fields(): RockField {
	return Object.values(STYLE.rocks).map((color) => ({ color, path: new Path2D() }))
}

function _material({ random, metal, stone, carbon }: FieldParams): number {
	const roll = random() * (metal + stone + carbon)
	return roll < metal ? 0 : roll < metal + stone ? 1 : 2
}

function ring(params: FieldParams): RockField {
	const { random, radius } = params
	const fields = _fields()
	const { min, max } = STYLE.beltRock
	for (let rock = 0; rock < radius * STYLE.beltRocksPerUnit; rock++) {
		const angle = random() * TAU
		const distance = radius + (random() + random() - 1) * (STYLE.beltWidth / 2)
		const size = min + (max - min) * random() ** 3
		_add({ path: fields[_material(params)]!.path, random, x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, radius: size })
	}
	return fields
}

function specimen(params: FieldParams): RockField {
	const { random, radius } = params
	const fields = _fields()
	for (let rock = 0; rock < SPECIMEN_ROCKS; rock++) {
		const angle = random() * TAU
		const distance = Math.sqrt(random()) * radius * 0.8
		const size = radius * (0.07 + random() ** 2 * 0.2)
		_add({ path: fields[_material(params)]!.path, random, x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, radius: size })
	}
	return fields
}

function draw({ ctx, fields }: DrawParams): void {
	for (const { color, path } of fields) {
		ctx.fillStyle = color
		ctx.fill(path)
	}
}

export const ROCKS = { ring, specimen, draw }
