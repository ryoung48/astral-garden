import { ATMOSPHERE } from "@/model/atmosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import { PLANET } from "@/model/planet"
import type { World } from "@/model/system/entities/types"
import { TIDES } from "@/model/tides"
import { RANDOM } from "@/shared/random"
import { RING_ART } from "@/ui/art/rings"
import type { Band, DrawParams, Liquid, Look, PlanetLook, RequestParams, Style } from "@/ui/art/surfaces/types"
import { CARBON_TOKENS, LIQUID_TOKENS, PLANET_TOKENS } from "@/ui/components/planet-tokens"
import { TOKENS } from "@/ui/components/tokens"
import type { Colors, Kind, SurfaceParams } from "@/ui/workers/surfaces/types"

const { surface: STYLE, rings: ringStyle, planetShadow } = TOKENS.system
const STYLES = PLANET_TOKENS satisfies Record<PlanetLook, object> as Record<PlanetLook, object> as Record<PlanetLook, Style>
const LIQUIDS: Partial<Record<string, Liquid>> = LIQUID_TOKENS
const DEGREE = Math.PI / 180
const TAU = 2 * Math.PI
const WATER = MAKEUP.CHEMISTRIES.indexOf("water")
const ARID = PLANET.type("arid")
const CLOUDED = new Set<Kind>(["veil", "banded", "envelope"])
const SEAFARING = new Set<Kind>(["living", "restless"])
const SEEDS = 2 ** 31

const _share = (from: number, to: number, value: number) => Math.max(0, Math.min(1, (value - from) / (to - from)))

function _style({ type, air, chemistry, surface, water }: World): Style {
	const style = STYLES[PLANET.TYPES[type]!]
	const phase = air <= ATMOSPHERE.TRACE ? "quiet" : "active"
	const sea = water === 0 && surface > CLIMATE.FREEZING[WATER]! ? "none" : MAKEUP.CHEMISTRIES[chemistry]!
	return { ...style, ...(style.variants?.[phase] ?? style.variants?.[sea] ?? style.variants?.water) }
}

function _seed(world: World): number {
	return Math.floor(world.diameter * 97 + world.mass * 1e6) % SEEDS
}

function _band(world: World): Band | undefined {
	return _style(world).bands?.find(({ above }) => world.kelvin > above)
}

function _look(world: World): Look {
	const looks = _band(world)?.looks ?? _style(world).looks
	return looks[Math.floor(world.diameter) % looks.length]!
}

function _soot(world: World): Look | null {
	const { kind } = _style(world)
	if (world.material !== PLANET.CARBON || CLOUDED.has(kind)) return null
	const looks: Look[] = CARBON_TOKENS[kind === "icy" ? "ice" : "rock"]
	return looks[Math.floor(world.diameter) % looks.length]!
}

function _liquid({ chemistry }: World): Liquid | null {
	return LIQUIDS[MAKEUP.CHEMISTRIES[chemistry]!] ?? null
}

function colorOf(world: World): string {
	const { kind, frozen } = _style(world)
	const liquid = SEAFARING.has(kind) ? _liquid(world) : null
	if (world.frozen) return liquid?.snow[1] ?? frozen!.color
	return (world.water > 0.5 && liquid ? liquid : (_soot(world) ?? _look(world))).color
}

function _frost({ type, thaw, lock }: World): number {
	const { polar, arid, locked, least } = STYLE.climate
	const caps = lock === TIDES.STAR ? locked : type === ARID ? arid : polar
	return Math.max(least, caps.edge.min + (caps.edge.max - caps.edge.min) * ((thaw - caps.thaw.min) / (caps.thaw.max - caps.thaw.min)))
}

function _thickness({ pressure }: World): number {
	const { from, to, most } = STYLE.climate.bar
	return Math.max(0, Math.min(most, Math.log(pressure / from) / Math.log(to / from)))
}

function _lanes({ day }: World): number {
	const { fast, slow, most, least } = STYLE.spin
	return most + (least - most) * _share(Math.log(fast), Math.log(slow), Math.log(day))
}

function request({ world, rings, light, radius }: RequestParams): SurfaceParams {
	const { kind, relief, clouds, air, dials, colors, bands } = _style(world)
	const { cold, least, ember, melt, kneaded, hazy, breath } = STYLE.climate
	const { color: _, air: own, ...look } = _look(world)
	const { color: __, air: amber, ...soot } = _soot(world) ?? { color: "" }
	const tint = amber ?? own
	const seed = _seed(world)
	const rng = RANDOM.create(seed)
	const patterns = _band(world)?.patterns
	const ranges = { ...dials, ...patterns?.[rng.randint({ min: 0, max: (patterns?.length ?? 1) - 1 })] }
	const rolled = Object.fromEntries(Object.entries(ranges).map(([name, [min, max]]) => [name, rng.uniform({ min: min!, max: max! })]))
	rolled.heat ??= bands ? _share(ember.from, ember.to, world.kelvin) : 0
	if (kind === "baked") rolled.heat = _share(melt.from, melt.to, world.hottest)
	if (kind === "volcanic") rolled.heat = _share(Math.log(kneaded.from), Math.log(kneaded.to), Math.log(world.heat))
	if (kind === "envelope") rolled.bands = _lanes(world)
	const living = SEAFARING.has(kind)
	const thickness = CLOUDED.has(kind) ? 1 : _thickness(world)
	const liquid = living ? _liquid(world) : null
	const { color: ___, air: haze, cloud, ramp, ...seas } = liquid ?? { color: "", air: tint ?? air?.color, cloud: STYLE.cloud, ramp: null }
	if (living) {
		rolled.sea = world.water
		rolled.frost = Math.max(_frost(world), rolled.rime ?? least)
		rolled.cold = _share(cold.from, cold.to, world.surface)
		rolled.cover = Math.max(hazy, rolled.cover! * thickness * (breath.least + (1 - breath.least) * _share(breath.from, breath.to, world.surface)))
	}
	return {
		pixels: STYLE.pixels.find(({ upTo }) => radius <= upTo)!.size,
		kind,
		seed,
		dials: { ...rolled, thick: clouds, iced: Number(world.frozen || (kind === "restless" && world.thaw < 0)) },
		colors: { ...colors, ...look, ...seas, ...(ramp && kind === "living" && world.type !== ARID && { ramp }), ...soot } as Colors,
		relief,
		air: air && { color: tint ?? haze!, depth: air.depth * thickness },
		cloud,
		rings: rings && { inner: rings.inner, outer: rings.outer, opacity: rings.opacity },
		locked: world.lock === TIDES.STAR,
		light,
		spin: rng.random() * TAU,
		lean: (rng.random() < 0.5 ? -1 : 1) * world.tilt * DEGREE,
		nod: rings ? (rng.random() < 0.5 ? -1 : 1) * rng.uniform(ringStyle.nod) : (rng.random() - 0.5) * STYLE.nod,
	}
}

function draw({ ctx, color, light, globe }: DrawParams): void {
	if (globe) {
		if (globe.rings) RING_ART.behind({ ctx, art: globe.rings })
		ctx.imageSmoothingQuality = "high"
		ctx.drawImage(globe.surface, -STYLE.reach, -STYLE.reach, 2 * STYLE.reach, 2 * STYLE.reach)
		if (globe.rings) RING_ART.inFront({ ctx, art: globe.rings })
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
