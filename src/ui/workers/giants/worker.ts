import { WORKER } from "@/ui/workers/client"
import type { GiantParams, ProjectParams } from "@/ui/workers/giants/types"

const FILES = import.meta.glob<string>("./images/*.webp", { eager: true, import: "default", query: "?url" })
const SIZE = 512
const NOD = 0.18
const TAU = 2 * Math.PI

async function _load(variant: number): Promise<ImageData> {
	const response = await fetch(FILES[`./images/${variant}.webp`]!)
	if (!response.ok) throw new Error(`giant texture ${variant}: ${response.status}`)
	const bitmap = await createImageBitmap(await response.blob())
	const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d")!
	ctx.drawImage(bitmap, 0, 0)
	return ctx.getImageData(0, 0, bitmap.width, bitmap.height)
}

function _project({ texture, spin }: ProjectParams): ImageData {
	const { width, height, data } = texture
	const disc = new ImageData(SIZE, SIZE)
	for (let row = 0; row < SIZE; row++) {
		for (let column = 0; column < SIZE; column++) {
			let x = ((column + 0.5) / SIZE) * 2 - 1
			let y = ((row + 0.5) / SIZE) * 2 - 1
			const outside = Math.max(1, Math.hypot(x, y))
			x /= outside
			y /= outside
			const z = Math.sqrt(Math.max(0, 1 - x * x - y * y))
			const south = y * Math.cos(NOD) - z * Math.sin(NOD)
			const near = y * Math.sin(NOD) + z * Math.cos(NOD)
			const across = ((Math.atan2(x, near) + spin) / TAU) * width
			const down = Math.max(0, Math.min(height - 1, (Math.asin(Math.max(-1, Math.min(1, south))) / Math.PI + 0.5) * height - 0.5))
			const left = Math.floor(across)
			const top = Math.floor(down)
			const at = (row * SIZE + column) * 4
			for (let corner = 0; corner < 4; corner++) {
				const right = corner % 2
				const lower = corner >> 1
				const weight = (right ? across - left : 1 - across + left) * (lower ? down - top : 1 - down + top)
				const from = (Math.min(height - 1, top + lower) * width + ((((left + right) % width) + width) % width)) * 4
				for (let channel = 0; channel < 3; channel++) disc.data[at + channel]! += data[from + channel]! * weight
			}
			disc.data[at + 3] = 255
		}
	}
	return disc
}

async function draw({ variant, spin }: GiantParams): Promise<ImageBitmap> {
	return createImageBitmap(_project({ texture: await _load(variant), spin }))
}

WORKER.serve({ scope: self as unknown as Worker, run: draw, transfer: (bitmap) => [bitmap] })
