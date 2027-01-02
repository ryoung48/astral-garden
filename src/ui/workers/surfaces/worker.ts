import { TOKENS } from "@/ui/components/tokens"
import { WORKER } from "@/ui/workers/client"
import { GLOBE } from "@/ui/workers/surfaces/globe"
import { GPU } from "@/ui/workers/surfaces/gpu"
import type { Gpu, Program, Target, Uniform } from "@/ui/workers/surfaces/gpu/types"
import { SHADERS } from "@/ui/workers/surfaces/shaders"
import type { CollideParams, DrawParams, GlobePicture, GlobeShaderParams, Kind, PaintParams, SurfaceParams } from "@/ui/workers/surfaces/types"

const { reach, star: starLight } = TOKENS.system.surface
const { blaze, rock } = TOKENS.system.collision
const SAMPLES = { width: 128, height: 64 }
const SHORE_PASSES = 2
const HEIGHT_CHANNEL = 2
const TEXELS_PER_WAVE = 4
const SEAFARING = new Set<Kind>(["living", "restless"])
const GASEOUS = new Set<Kind>(["veil", "banded", "envelope"])
const MOST_COMMON_FIRST: GlobeShaderParams[] = [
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

const _surface = (params: GlobeShaderParams) => _program(`${params.kind}:${params.cloudy}`, () => SHADERS.surface(params))
const _collided = () => _program("collided", () => SHADERS.collided)
const _craggy = () => _program("craggy", () => SHADERS.craggy)
const _light = () => _program("light", () => SHADERS.light)

async function _prepare(): Promise<void> {
	await Promise.all([_light(), _craggy(), ...MOST_COMMON_FIRST.map(_surface), _collided()])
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

function _resize(pixels: number): void {
	gpu!.canvas.width = pixels
	gpu!.canvas.height = pixels
}

async function _globe({ picture, pixels, kind, seed, dials, colors, relief, air, cloud, light, sunlight, rings, ...turn }: GlobePicture): Promise<void> {
	const star = GLOBE.star({ light })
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
		uGlobe: GLOBE.axes({ ...turn, star }),
	}
	if (SEAFARING.has(kind)) uniforms.uShore = await _shore(program, uniforms)
	const target = gpu!.target(pixels, pixels)
	await gpu!.runInSlices({ program, target, width: pixels, height: pixels, uniforms })
	if (!picture) _resize(pixels)
	gpu!.bind(target)
	gpu!.run({
		program: lighting,
		target: picture,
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
			uPole: Float32Array.from(GLOBE.pole({ ...turn, star })),
			uRings: Float32Array.of(rings?.inner ?? 0, rings?.outer ?? 0, rings?.opacity ?? 0),
			uFill: starLight.fill,
			uPower: starLight.power,
			uSunlight: sunlight,
		},
	})
	gpu!.release(target)
}

async function _rock({ surface, picture }: PaintParams): Promise<void> {
	const { pixels, seed, dials, colors, sunlight } = surface
	const star = GLOBE.star(surface)
	const program = await _craggy()
	if (!picture) _resize(pixels)
	gpu!.run({
		program,
		target: picture,
		width: pixels,
		height: pixels,
		uniforms: {
			..._uniforms({ dials, colors }),
			uRampCount: colors.ramp!.length,
			uSeed: seed,
			uPixels: pixels,
			uReach: reach,
			uFinest: pixels / TEXELS_PER_WAVE,
			uGlobe: GLOBE.axes({ ...surface, star }),
			uStar: Float32Array.from(star),
			uFill: starLight.fill,
			uPower: starLight.power,
			uSunlight: sunlight,
		},
	})
}

async function _paint({ surface, picture }: PaintParams): Promise<void> {
	const { kind } = surface
	if (kind === "craggy") await _rock({ surface, picture })
	else await _globe({ ...surface, kind, picture })
}

async function _collide({ surface, impact: { other, size, apart, angle, toward, reach: wide, pixels } }: CollideParams): Promise<void> {
	const program = await _collided()
	const pictures: Target[] = []
	for (const globe of [surface, other]) {
		const picture = gpu!.picture(globe.pixels, globe.pixels)
		pictures.push(picture)
		await _paint({ surface: globe, picture })
	}
	_resize(pixels)
	for (const [unit, picture] of pictures.entries()) gpu!.bind(picture, unit)
	const across = Math.sqrt(1 - toward * toward)
	gpu!.run({
		program,
		target: null,
		width: pixels,
		height: pixels,
		uniforms: {
			uLarge: 0,
			uSmall: 1,
			uSeed: surface.seed,
			uPixels: pixels,
			uFinest: pixels / TEXELS_PER_WAVE,
			uWide: wide,
			uReach: reach,
			uSize: size,
			uApart: apart,
			uToward: Float32Array.of(Math.cos(angle) * across, Math.sin(angle) * across, toward),
			uStar: Float32Array.from(GLOBE.star(surface)),
			uBlaze: _rgb(blaze),
			uRock: _rgb(rock),
		},
	})
	for (const picture of pictures) gpu!.release(picture)
}

async function _draw({ surface, impact }: DrawParams): Promise<ImageBitmap> {
	if (impact) await _collide({ surface, impact })
	else await _paint({ surface, picture: null })
	return gpu!.canvas.transferToImageBitmap()
}

function draw(params: DrawParams): Promise<ImageBitmap> {
	const next = last.then(() => _draw(params))
	last = next.catch(() => undefined)
	return next
}

WORKER.serve({ scope: self as unknown as Worker, run: draw, transfer: (bitmap) => [bitmap] })
_prepare().catch((error) => console.error(error))
