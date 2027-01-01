import { PLANET } from "@/model/planet"
import type { World } from "@/model/system/entities/types"
import { RANDOM } from "@/shared/random"
import type { Climate, DrawParams, Look, PlanetLook, RequestParams, Style } from "@/ui/art/surfaces/types"
import { PLANET_TOKENS } from "@/ui/components/planet-tokens"
import { TOKENS } from "@/ui/components/tokens"
import type { Colors, SurfaceParams } from "@/ui/workers/surfaces/types"

const { surface: STYLE, planetShadow } = TOKENS.system
const STYLES = PLANET_TOKENS satisfies Record<PlanetLook, object> as Record<PlanetLook, object> as Record<PlanetLook, Style>
const TAU = 2 * Math.PI
const ARID = PLANET.type("arid")
const SEEDS = 2 ** 31

const _share = (from: number, to: number, value: number) => Math.max(0, Math.min(1, (value - from) / (to - from)))

function _seed(world: World): number {
	return Math.floor(world.diameter * 97 + world.mass * 1e6) % SEEDS
}

function _look(world: World): Look {
	const style = STYLES[PLANET.TYPES[world.type]!]
	const looks = style.zones?.[world.zone + Number(world.kelvin < STYLE.climate.chill)] ?? style.looks
	return looks[Math.floor(world.diameter) % looks.length]!
}

function colorOf(world: World): string {
	const { frozen } = STYLES[PLANET.TYPES[world.type]!]
	return world.frozen ? frozen!.color : _look(world).color
}

function _climate({ type, kelvin }: World): Climate {
	const { polar, arid, cold, breath } = STYLE.climate
	const caps = type === ARID ? arid : polar
	return {
		frost: caps.edge.min + (caps.edge.max - caps.edge.min) * ((kelvin - caps.kelvin.min) / (caps.kelvin.max - caps.kelvin.min)),
		cold: _share(cold.from, cold.to, kelvin),
		breath: breath.least + (1 - breath.least) * _share(breath.from, breath.to, kelvin),
	}
}

function request({ world, light, radius }: RequestParams): SurfaceParams {
	const { kind, relief, clouds, air, locked, dials, colors, frozen } = STYLES[PLANET.TYPES[world.type]!]
	const { color: _, ...look } = _look(world)
	const seed = _seed(world)
	const rng = RANDOM.create(seed)
	const rolled = Object.fromEntries(Object.entries(dials).map(([name, [min, max]]) => [name, rng.uniform({ min: min!, max: max! })]))
	if (kind === "banded") rolled.heat = _share(STYLE.climate.ember.from, STYLE.climate.ember.to, world.kelvin)
	const climate = frozen ? _climate(world) : null
	if (climate) {
		rolled.frost = Math.max(STYLE.climate.least, climate.frost)
		rolled.cold = climate.cold
		rolled.cover! *= climate.breath
	}
	return {
		pixels: STYLE.pixels.find(({ upTo }) => radius <= upTo)!.size,
		kind,
		seed,
		dials: { ...rolled, thick: clouds, iced: Number(world.frozen) },
		colors: { ...colors, ...look } as Colors,
		relief,
		air: air && { color: air.color, depth: air.depth * (climate?.breath ?? 1) },
		locked,
		light,
		spin: rng.random() * TAU,
		lean: (rng.random() - 0.5) * STYLE.lean,
		nod: (rng.random() - 0.5) * STYLE.nod,
	}
}

function draw({ ctx, color, light, surface }: DrawParams): void {
	if (surface) {
		ctx.imageSmoothingQuality = "high"
		ctx.drawImage(surface, -STYLE.reach, -STYLE.reach, 2 * STYLE.reach, 2 * STYLE.reach)
		return
	}
	const shadow = ctx.createRadialGradient(Math.cos(light) / 2, Math.sin(light) / 2, 0.25, 0, 0, 1.5)
	for (const stop of planetShadow) shadow.addColorStop(stop.at, stop.color)
	ctx.beginPath()
	ctx.arc(0, 0, 1, 0, TAU)
	for (const fill of [color, shadow]) {
		ctx.fillStyle = fill
		ctx.fill()
	}
}

export const SURFACES = { colorOf, request, draw }
