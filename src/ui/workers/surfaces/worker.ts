import { TOKENS } from "@/ui/components/tokens"
import { WORKER } from "@/ui/workers/client"
import type { Globe, GlobeParams, PaintParams, Sheet, SurfaceParams, Vector } from "@/ui/workers/surfaces/types"

const FILES = import.meta.glob<string>("./maps/*.webp", { eager: true, import: "default", query: "?url" })
const { reach, star: starLight } = TOKENS.system.surface
const ROWS = 512
const COLOR = 0
const EAST = 1
const NORTH = 2
const MASK = 3
const STEEPEST = 12
const TAU = 2 * Math.PI
const SHADES = 4096
const LINEAR = Float32Array.from({ length: 256 }, (_, value) => (value / 255) ** 2.2)
const SCREEN = Uint8ClampedArray.from({ length: SHADES + 1 }, (_, value) => Math.round((value / SHADES) ** (1 / 2.2) * 255))
const sheets = new Map<string, Promise<Sheet>>()

async function _load(name: string): Promise<Sheet> {
	const response = await fetch(FILES[`./maps/${name}.webp`]!)
	if (!response.ok) throw new Error(`surface map ${name}: ${response.status}`)
	const bitmap = await createImageBitmap(await response.blob())
	const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d")!
	ctx.drawImage(bitmap, 0, 0)
	return ctx.getImageData(0, 0, bitmap.width, bitmap.height)
}

function _sheet(name: string): Promise<Sheet> {
	const known = sheets.get(name)
	if (known) return known
	const loading = _load(name)
	sheets.set(name, loading)
	loading.catch(() => sheets.delete(name))
	return loading
}

function _unit([x, y, z]: Vector): Vector {
	const length = Math.hypot(x, y, z)
	return [x / length, y / length, z / length]
}

const _dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const _cross = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const _smooth = (share: number) => {
	const held = Math.max(0, Math.min(1, share))
	return held * held * (3 - 2 * held)
}

function _globe({ locked, star, spin, lean, nod }: GlobeParams): Globe {
	let pole = _unit([Math.sin(lean), -Math.cos(lean), nod])
	if (locked) {
		const along = _dot(pole, star)
		pole = _unit([pole[0] - star[0] * along, pole[1] - star[1] * along, pole[2] - star[2] * along])
		return { pole, prime: star, east: _cross(pole, star) }
	}
	const side = _unit(_cross(pole, [0, 0, 1]))
	const front = _cross(side, pole)
	const prime = side.map((part, axis) => part * Math.cos(spin) + front[axis]! * Math.sin(spin)) as Vector
	return { pole, prime, east: _cross(pole, prime) }
}

function _paint({ pixels, sheet, weather, finish, relief, clouds, air, light, tint, ...turn }: PaintParams): ImageData {
	const disc = new ImageData(pixels, pixels)
	const star = _unit([Math.cos(light) * starLight.across, Math.sin(light) * starLight.across, starLight.toward])
	const half = _unit([star[0], star[1], star[2] + 1])
	const globe = _globe({ ...turn, star })
	const { pole, prime, east } = globe
	const { width, data } = sheet
	const sky = air ? [1, 3, 5].map((at) => LINEAR[Number.parseInt(air.color.slice(at, at + 2), 16)]!) : [0, 0, 0]
	const perUnit = pixels / 2 / reach
	const texel = { left: 0, top: 0, across: 0, down: 0 }

	const aim = (longitude: number, latitude: number) => {
		const u = ((((longitude / TAU + 0.5) * width - 0.5) % width) + width) % width
		const v = Math.max(0, Math.min(ROWS - 1.001, (0.5 - latitude / Math.PI) * ROWS - 0.5))
		texel.left = Math.floor(u)
		texel.top = Math.floor(v)
		texel.across = u - texel.left
		texel.down = v - texel.top
	}
	const read = (from: Uint8ClampedArray, panel: number, channel: number, table: Float32Array | null) => {
		const { left, top, across, down } = texel
		const right = left + 1 === width ? 0 : left + 1
		const row = (panel * ROWS + top) * width
		const a = from[(row + left) * 4 + channel]!
		const b = from[(row + right) * 4 + channel]!
		const c = from[(row + width + left) * 4 + channel]!
		const d = from[(row + width + right) * 4 + channel]!
		if (table) return (table[a]! * (1 - across) + table[b]! * across) * (1 - down) + (table[c]! * (1 - across) + table[d]! * across) * down
		return ((a * (1 - across) + b * across) * (1 - down) + (c * (1 - across) + d * across) * down) / 255
	}
	const overcast = (x: number, y: number, z: number) => {
		const north = x * pole[0] + y * pole[1] + z * pole[2]
		const along = Math.atan2(x * east[0] + y * east[1] + z * east[2], x * prime[0] + y * prime[1] + z * prime[2])
		aim(along + clouds!.spin, Math.asin(Math.max(-1, Math.min(1, north))))
		return read(weather!.data, COLOR, 0, null) * clouds!.cover
	}

	for (let row = 0; row < pixels; row++) {
		for (let column = 0; column < pixels; column++) {
			let x = (column + 0.5 - pixels / 2) / perUnit
			let y = (row + 0.5 - pixels / 2) / perUnit
			const away = Math.hypot(x, y)
			const at = (row * pixels + column) * 4
			const edge = Math.max(0, Math.min(1, (1 - away) * perUnit + 0.5))
			if (edge === 0) {
				if (!air || away > reach) continue
				const lit = _smooth(((x * star[0] + y * star[1]) / away + 0.45) / 1.1)
				const fade = Math.exp((1 - away) / (0.008 + 0.016 * air.depth)) * (1 - (away - 1) / (reach - 1))
				for (let channel = 0; channel < 3; channel++) disc.data[at + channel] = SCREEN[Math.round(sky[channel]! ** 0.8 * SHADES)]!
				disc.data[at + 3] = 255 * Math.min(1, lit * fade * 0.75 * air.depth)
				continue
			}
			if (away > 1) {
				x /= away
				y /= away
			}
			const z = Math.sqrt(Math.max(0, 1 - x * x - y * y))
			const north = Math.max(-1, Math.min(1, x * pole[0] + y * pole[1] + z * pole[2]))
			aim(Math.atan2(x * east[0] + y * east[1] + z * east[2], x * prime[0] + y * prime[1] + z * prime[2]), Math.asin(north))

			let nx = x
			let ny = y
			let nz = z
			let mask = 0
			if (finish !== "gas") {
				mask = read(data, MASK, 0, null)
				const level = Math.max(0.05, Math.sqrt(1 - north * north))
				const ex = (pole[1] * z - pole[2] * y) / level
				const ey = (pole[2] * x - pole[0] * z) / level
				const ez = (pole[0] * y - pole[1] * x) / level
				const slopeEast = (read(data, EAST, 0, null) * 2 - 1) * STEEPEST * relief
				const slopeNorth = (read(data, NORTH, 0, null) * 2 - 1) * STEEPEST * relief
				nx -= slopeEast * ex + slopeNorth * (y * ez - z * ey)
				ny -= slopeEast * ey + slopeNorth * (z * ex - x * ez)
				nz -= slopeEast * ez + slopeNorth * (x * ey - y * ex)
				const length = Math.hypot(nx, ny, nz)
				nx /= length
				ny /= length
				nz /= length
			}
			const facing = x * star[0] + y * star[1] + z * star[2]
			const dusk = _smooth((facing + 0.06) / 0.2)
			const direct = Math.max(0, nx * star[0] + ny * star[1] + nz * star[2]) * dusk
			const water = finish === "water" ? mask : 0
			const glow = finish === "glow" ? mask : 0
			const colors = [read(data, COLOR, 0, LINEAR), read(data, COLOR, 1, LINEAR), read(data, COLOR, 2, LINEAR)]
			let cover = 0
			let shade = 1
			if (clouds) {
				shade = 1 - 0.55 * overcast(x + star[0] * 0.02, y + star[1] * 0.02, z + star[2] * 0.02)
				cover = overcast(x, y, z)
			}
			const shine = water * (1 - cover) * Math.max(0, nx * half[0] + ny * half[1] + nz * half[2]) ** 90 * dusk * 0.55
			const rim = (1 - z) ** 3
			const veil = air ? Math.min(1, air.depth * (0.07 + 0.85 * rim)) : 0
			const day = Math.max(0, facing) * dusk
			for (let channel = 0; channel < 3; channel++) {
				const base = colors[channel]! * tint[channel]!
				let color = base * (starLight.fill + starLight.power * direct * shade) * (1 - 0.6 * glow) + shine
				color += base * glow * 1.25
				color += (0.86 * (starLight.fill + starLight.power * day) - color) * cover
				color += (sky[channel]! * (starLight.fill + 1.15 * Math.sqrt(day)) - color) * veil
				disc.data[at + channel] = SCREEN[Math.round(Math.max(0, Math.min(1, color)) * SHADES)]!
			}
			disc.data[at + 3] = 255 * edge
		}
	}
	return disc
}

async function draw(params: SurfaceParams): Promise<ImageBitmap> {
	const [sheet, weather] = await Promise.all([_sheet(params.map), params.clouds ? _sheet(params.clouds.map) : null])
	return createImageBitmap(_paint({ ...params, sheet, weather }))
}

WORKER.serve({ scope: self as unknown as Worker, run: draw, transfer: (bitmap) => [bitmap] })
