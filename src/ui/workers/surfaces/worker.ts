import { TOKENS } from "@/ui/components/tokens"
import { WORKER } from "@/ui/workers/client"
import { GPU } from "@/ui/workers/surfaces/gpu"
import type { Gpu, Program, Uniform } from "@/ui/workers/surfaces/gpu/types"
import { SHADERS } from "@/ui/workers/surfaces/shaders"
import type { GlobeParams, Kind, ShaderParams, SurfaceParams, Vector } from "@/ui/workers/surfaces/types"

const { reach, star: starLight } = TOKENS.system.surface
const SAMPLES = { width: 128, height: 64 }
const SHORE_PASSES = 2
const HEIGHT_CHANNEL = 2
const TEXELS_PER_WAVE = 4
const SEAFARING = new Set<Kind>(["living", "restless"])
const GASEOUS = new Set<Kind>(["veil", "banded", "envelope"])
const MOST_COMMON_FIRST: ShaderParams[] = [
	{ kind: "rocky", cloudy: false },
	{ kind: "living", cloudy: true },
	{ kind: "banded", cloudy: false },
	{ kind: "icy", cloudy: false },
	{ kind: "envelope", cloudy: false },
	{ kind: "volcanic", cloudy: false },
	{ kind: "molten", cloudy: false },
	{ kind: "restless", cloudy: true },
	{ kind: "baked", cloudy: false },
	{ kind: "veil", cloudy: false },
	{ kind: "molten", cloudy: true },
]
const UNLIT = Array(4).fill("#000000")
const programs = new Map<string, Promise<Program>>()
let gpu: Gpu | null = null
let last: Promise<unknown> = Promise.resolve()

function _program(name: string, source: () => string): Promise<Program> {
	const known = programs.get(name)
	if (known) return known
	gpu ??= GPU.create()
	const program = gpu.compile(SHADERS.vertex, source())
	programs.set(name, program)
	return program
}

const _surface = (params: ShaderParams) => _program(`${params.kind}:${params.cloudy}`, () => SHADERS.surface(params))
const _light = () => _program("light", () => SHADERS.light)

async function _prepare(): Promise<void> {
	await Promise.all([_light(), ...MOST_COMMON_FIRST.map(_surface)])
}

function _unit([x, y, z]: Vector): Vector {
	const length = Math.hypot(x, y, z)
	return [x / length, y / length, z / length]
}

const _dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const _cross = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

function _globe({ locked, star, spin, lean, nod }: GlobeParams): Float32Array {
	let pole = _unit([Math.sin(lean), -Math.cos(lean), nod])
	let prime = star
	if (locked) {
		const along = _dot(pole, star)
		pole = _unit([pole[0] - star[0] * along, pole[1] - star[1] * along, pole[2] - star[2] * along])
	} else {
		const side = _unit(_cross(pole, [0, 0, 1]))
		const front = _cross(side, pole)
		prime = side.map((part, axis) => part * Math.cos(spin) + front[axis]! * Math.sin(spin)) as Vector
	}
	const east = _cross(pole, prime)
	return Float32Array.from([0, 1, 2].flatMap((axis) => [prime[axis]!, pole[axis]!, east[axis]!]))
}

function _rgb(colors: string[]): Float32Array {
	return Float32Array.from(colors.flatMap((color) => [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16) / 255)))
}

function _uniforms({ dials, colors }: Pick<SurfaceParams, "dials" | "colors">): Record<string, Uniform> {
	const name = (key: string) => `u${key[0]!.toUpperCase()}${key.slice(1)}`
	return Object.fromEntries([
		...Object.entries(dials).map(([key, value]) => [name(key), value]),
		...Object.entries(colors).map(([key, value]) => [name(key), _rgb(value)]),
	])
}

async function _shore(program: Program, uniforms: Record<string, Uniform>): Promise<number> {
	const { width, height } = SAMPLES
	const target = gpu!.target(width, height)
	let shore = 0
	for (let pass = 0; pass < SHORE_PASSES; pass++) {
		gpu!.run({
			program,
			target,
			width,
			height,
			uniforms: { ...uniforms, uShore: shore, uUnrolled: true, uSize: Float32Array.of(width, height), uFinest: width / TEXELS_PER_WAVE },
		})
		const heights = (await gpu!.read(target)).filter((_, index) => index % 4 === HEIGHT_CHANNEL).sort()
		shore = heights[Math.min(heights.length - 1, Math.floor((uniforms.uSea as number) * heights.length))]!
	}
	gpu!.release(target)
	return shore
}

async function _draw({ pixels, kind, seed, dials, colors, relief, air, cloud, light, ...turn }: SurfaceParams): Promise<ImageBitmap> {
	const star = _unit([Math.cos(light) * starLight.across, Math.sin(light) * starLight.across, starLight.toward])
	const cloudy = dials.cover! > 0
	const [program, lighting] = await Promise.all([_surface({ kind, cloudy }), _light()])
	const uniforms: Record<string, Uniform> = {
		..._uniforms({ dials, colors }),
		uRampCount: colors.ramp!.length,
		uSeed: seed,
		uSize: Float32Array.of(pixels, pixels),
		uReach: reach,
		uFinest: pixels / TEXELS_PER_WAVE,
		uUnrolled: false,
		uLocked: Number(turn.locked),
		uGlobe: _globe({ ...turn, star }),
	}
	if (SEAFARING.has(kind)) uniforms.uShore = await _shore(program, uniforms)
	const target = gpu!.target(pixels, pixels)
	await gpu!.runInSlices({ program, target, width: pixels, height: pixels, uniforms })
	gpu!.canvas.width = pixels
	gpu!.canvas.height = pixels
	gpu!.bind(target)
	gpu!.run({
		program: lighting,
		target: null,
		width: pixels,
		height: pixels,
		uniforms: {
			uGround: 0,
			uPixels: pixels,
			uReach: reach,
			uRelief: relief,
			uWaterShine: Number(SEAFARING.has(kind)),
			uLava: Number(["molten", "baked", "volcanic"].includes(kind)),
			uEmber: GASEOUS.has(kind) ? dials.heat! : 0,
			uGlow: _rgb(colors.glow ?? UNLIT),
			uAir: _rgb([air?.color ?? "#000000"]),
			uCloud: _rgb([cloud]),
			uDepth: air?.depth ?? 0,
			uStar: Float32Array.from(star),
			uFill: starLight.fill,
			uPower: starLight.power,
		},
	})
	gpu!.release(target)
	return gpu!.canvas.transferToImageBitmap()
}

function draw(params: SurfaceParams): Promise<ImageBitmap> {
	const next = last.then(() => _draw(params))
	last = next.catch(() => undefined)
	return next
}

WORKER.serve({ scope: self as unknown as Worker, run: draw, transfer: (bitmap) => [bitmap] })
_prepare().catch((error) => console.error(error))
