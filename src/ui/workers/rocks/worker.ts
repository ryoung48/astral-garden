import { RANDOM } from "@/shared/random"
import { WORKER } from "@/ui/workers/client"
import type { AtlasParams, Boulder, Shaded, TileParams, Vector } from "@/ui/workers/rocks/types"

const FACETS = 11
const PITS = 22
const STEPS = 22
const BUMP = 0.05

const _dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const _smooth = (from: number, to: number, value: number) => {
	const share = Math.max(0, Math.min(1, (value - from) / (to - from)))
	return share * share * (3 - 2 * share)
}

function _direction(random: () => number): Vector {
	const z = random() * 2 - 1
	const around = random() * 2 * Math.PI
	const wide = Math.sqrt(1 - z * z)
	return [Math.cos(around) * wide, Math.sin(around) * wide, z]
}

function _lattice(x: number, y: number, z: number, seed: number): number {
	let hash = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(seed, 1274126177)
	hash = Math.imul(hash ^ (hash >>> 13), 1103515245)
	return ((hash ^ (hash >>> 16)) >>> 0) / 2147483648 - 1
}

function _noise(x: number, y: number, z: number, seed: number): number {
	const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
	const [u, v, w] = [_smooth(0, 1, x - i), _smooth(0, 1, y - j), _smooth(0, 1, z - k)]
	let sum = 0
	for (let corner = 0; corner < 8; corner++) {
		const [a, b, c] = [corner & 1, (corner >> 1) & 1, corner >> 2]
		sum += (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w) * _lattice(i + a, j + b, k + c, seed)
	}
	return sum
}

function _rough([x, y, z]: Vector, seed: number): number {
	let sum = 0
	let scale = 5
	let gain = 0.5
	for (let octave = 0; octave < 5; octave++) {
		sum += gain * _noise(x * scale, y * scale, z * scale, seed + octave)
		scale *= 2.1
		gain *= 0.62
	}
	return sum
}

function _boulder(shape: number): Boulder {
	const { random } = RANDOM.create(RANDOM.seedToNumber(`rock:${shape}`))
	return {
		seed: shape * 101 + 7,
		stretch: [0.82 + random() * 0.3, 0.68 + random() * 0.3, 0.8 + random() * 0.2],
		facets: Array.from({ length: FACETS }, () => ({ at: _direction(random), reach: 0.72 + random() * 0.24 })),
		pits: Array.from({ length: PITS }, () => {
			const size = 0.07 + 0.38 * random() ** 3
			return { at: _direction(random), size, depth: size * (0.16 + random() * 0.16) }
		}),
	}
}

function _reach(at: Vector, { seed, stretch, facets, pits }: Boulder): number {
	let reach = 1 / Math.hypot(at[0] / stretch[0], at[1] / stretch[1], at[2] / stretch[2])
	for (const facet of facets) {
		const facing = _dot(at, facet.at)
		if (facing <= 0) continue
		const flat = facet.reach / facing
		const blend = Math.max(0, 0.12 - Math.abs(reach - flat)) / 0.12
		reach = Math.min(reach, flat) - blend * blend * 0.03
	}
	reach += 0.07 * _noise(at[0] * 2.4, at[1] * 2.4, at[2] * 2.4, seed)
	for (const pit of pits) {
		const away = Math.sqrt(Math.max(0, 2 - 2 * _dot(at, pit.at))) / pit.size
		if (away < 1.5) reach += away < 1 ? pit.depth * (1.25 * away * away - 1) : pit.depth * 0.25 * (1 - _smooth(1, 1.5, away))
	}
	return reach
}

function _shade({ boulder, pixels, reach, light }: TileParams): Shaded {
	const depth = new Float32Array(pixels * pixels)
	const shaded: Shaded = { light: new Float32Array(depth.length), tone: new Float32Array(depth.length), cover: new Float32Array(depth.length) }
	const unit = (2 * reach) / pixels
	for (let index = 0; index < depth.length; index++) {
		const x = ((index % pixels) + 0.5) * unit - reach
		const y = (Math.floor(index / pixels) + 0.5) * unit - reach
		let z = reach
		let nearest = Number.POSITIVE_INFINITY
		let at: Vector = [0, 0, 1]
		for (let step = 0; step < STEPS && z > -0.3; step++) {
			const length = Math.hypot(x, y, z)
			at = [x / length, y / length, z / length]
			const gap = length - _reach(at, boulder)
			nearest = Math.min(nearest, gap)
			if (gap < unit / 8) break
			z -= Math.max(gap * 0.8, unit / 4)
		}
		shaded.cover[index] = Math.max(0, Math.min(1, 1 - nearest / unit))
		const rough = shaded.cover[index]! > 0 ? _rough(at, boulder.seed) : 0
		shaded.tone[index] = rough
		depth[index] = z + BUMP * rough
	}
	const size = Math.hypot(light.across, light.toward)
	for (let index = 0; index < depth.length; index++) {
		if (shaded.cover[index] === 0) continue
		const side = (offset: number) => (shaded.cover[index + offset]! > 0 ? depth[index + offset]! : depth[index]! - unit)
		const slopeX = (side(1) - side(-1)) / (2 * unit)
		const slopeY = (side(pixels) - side(-pixels)) / (2 * unit)
		const facing = (light.toward - slopeX * light.across) / size / Math.hypot(slopeX, slopeY, 1)
		shaded.light[index] = light.fill + light.power * Math.max(0, facing)
	}
	return shaded
}

const _linear = (hex: string) => [1, 3, 5].map((at) => (Number.parseInt(hex.slice(at, at + 2), 16) / 255) ** 2.2)

function atlas({ pixels, shapes, reach, ramps, light }: AtlasParams): ImageBitmap {
	const canvas = new OffscreenCanvas(pixels * shapes, pixels * ramps.length)
	const ctx = canvas.getContext("2d")!
	for (let shape = 0; shape < shapes; shape++) {
		const shaded = _shade({ boulder: _boulder(shape), pixels, reach, light })
		for (const [row, ramp] of ramps.entries()) {
			const [dark, pale] = ramp.map(_linear) as [number[], number[]]
			const image = ctx.createImageData(pixels, pixels)
			for (let index = 0; index < shaded.cover.length; index++) {
				const share = Math.max(0, Math.min(1, 0.5 + 0.9 * shaded.tone[index]!))
				for (let channel = 0; channel < 3; channel++) {
					const color = dark[channel]! + (pale[channel]! - dark[channel]!) * share
					image.data[index * 4 + channel] = 255 * Math.min(1, color * shaded.light[index]!) ** (1 / 2.2)
				}
				image.data[index * 4 + 3] = 255 * shaded.cover[index]!
			}
			ctx.putImageData(image, shape * pixels, row * pixels)
		}
	}
	return canvas.transferToImageBitmap()
}

WORKER.serve({ scope: self as unknown as Worker, run: atlas, transfer: (bitmap) => [bitmap] })
