import type { BoulderParams, DrawParams, FieldParams, RockField, RockParams, SpecimenParams } from "@/ui/art/rocks/types"
import { TOKENS } from "@/ui/components/tokens"

const STYLE = TOKENS.system
const TAU = 2 * Math.PI
const SPECIMEN_ROCKS = 26
const BOULDER_CORNERS = 28
const BOULDER_PITS = 9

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

function _boulder({ ctx, random, x, y, radius, color }: BoulderParams): void {
	const path = new Path2D()
	const bumps = Array.from({ length: 3 }, (_, bump) => ({ waves: bump + 2, phase: random() * TAU, height: 0.16 / (bump + 1) }))
	for (let corner = 0; corner < BOULDER_CORNERS; corner++) {
		const angle = (TAU * corner) / BOULDER_CORNERS
		const swell = bumps.reduce((sum, { waves, phase, height }) => sum + height * Math.sin(angle * waves + phase), 0)
		const reach = radius * (0.85 + swell + random() * 0.07)
		path.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach)
	}
	path.closePath()
	ctx.save()
	ctx.clip(path)
	ctx.fillStyle = color
	ctx.fill(path)
	for (let pit = 0; pit < BOULDER_PITS; pit++) {
		const angle = random() * TAU
		const distance = Math.sqrt(random()) * radius
		const size = radius * (0.05 + 0.2 * random() ** 2)
		const at = { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance }
		for (const { offset, fill } of STYLE.boulderPit) {
			ctx.fillStyle = fill
			ctx.beginPath()
			ctx.arc(at.x + offset * size, at.y + offset * size, size, 0, TAU)
			ctx.fill()
		}
	}
	const shade = ctx.createRadialGradient(x - radius * 0.45, y - radius * 0.45, 0, x - radius * 0.3, y - radius * 0.3, radius * 1.5)
	for (const stop of STYLE.boulderShade) shade.addColorStop(stop.at, stop.color)
	ctx.fillStyle = shade
	ctx.fill(path)
	ctx.restore()
}

function specimen({ ctx, ...params }: SpecimenParams): void {
	const { random, radius } = params
	const colors = Object.values(STYLE.rocks)
	const sizes = Array.from({ length: SPECIMEN_ROCKS }, () => radius * (0.05 + random() ** 2 * 0.24)).sort((a, b) => a - b)
	for (const size of sizes) {
		const angle = random() * TAU
		const distance = Math.sqrt(random()) * radius * 0.8
		_boulder({ ctx, random, x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, radius: size, color: colors[_material(params)]! })
	}
}

function draw({ ctx, fields }: DrawParams): void {
	for (const { color, path } of fields) {
		ctx.fillStyle = color
		ctx.fill(path)
	}
}

export const ROCKS = { ring, specimen, draw }
