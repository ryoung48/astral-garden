import { ATMOSPHERE } from "@/model/atmosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import type { Collision } from "@/model/collision/types"
import { PLANET } from "@/model/planet"
import type { World } from "@/model/system/entities/types"
import { TIDES } from "@/model/tides"
import { RANDOM } from "@/shared/random"
import { RING_ART } from "@/ui/art/rings"
import type {
	Band,
	DrawParams,
	FrostParams,
	ImpactParams,
	Liquid,
	Look,
	PlanetLook,
	RequestParams,
	SmolderParams,
	Style,
	YoungAir,
	Youth,
} from "@/ui/art/surfaces/types"
import { CARBON_TOKENS, LIQUID_TOKENS, PLANET_TOKENS, YOUNG_TOKENS } from "@/ui/components/planet-tokens"
import { TOKENS } from "@/ui/components/tokens"
import type { Colors, Impact, Kind, SurfaceParams } from "@/ui/workers/surfaces/types"

const { surface: STYLE, collision: COLLISION_STYLE, rings: ringStyle, planetShadow } = TOKENS.system
const STYLES = PLANET_TOKENS satisfies Record<PlanetLook, object> as Record<PlanetLook, object> as Record<PlanetLook, Style>
const LIQUIDS: Partial<Record<string, Liquid>> = LIQUID_TOKENS
const DEGREE = Math.PI / 180
const TAU = 2 * Math.PI
const WATER = MAKEUP.CHEMISTRIES.indexOf("water")
const ARID = PLANET.type("arid")
const CLOUDED = new Set<Kind>(["veil", "banded", "envelope"])
const SEAFARING = new Set<Kind>(["living", "restless"])
const CRUSTABLE = new Set<Kind>(["rocky", "baked", "living", "restless"])
const JOVIAN = PLANET.type("jovian")
const MAGMA = new Set(["proto-dwarf", "proto-terrestrial", "proto-helian"].map((type) => PLANET.TYPES.indexOf(type as PlanetLook)))
const YOUNG_AIRS: Partial<Record<string, YoungAir[]>> = YOUNG_TOKENS.airs
const SEEDS = 2 ** 31

const _share = (from: number, to: number, value: number) => Math.max(0, Math.min(1, (value - from) / (to - from)))

function _pixels(radius: number): number {
	return STYLE.pixels.find(({ upTo }) => radius <= upTo)!.size
}

function _youth({ type, age, crusted, kelvin, water }: World): Youth | null {
	const { until, scarred, hot } = STYLE.young
	if (MAGMA.has(type)) return "magma"
	if (age >= until) return null
	if (type === JOVIAN) return kelvin < hot ? "giant" : null
	const { kind } = STYLES[PLANET.TYPES[type]!]
	return crusted < scarred && CRUSTABLE.has(kind) && (water === 0 || kind === "rocky") ? "scarred" : null
}

function _style(world: World): Style {
	const { type, air, chemistry, surface, water } = world
	const style = STYLES[PLANET.TYPES[type]!]
	if (_youth(world) === "scarred") return { ...style, ...(YOUNG_TOKENS.scarred as Partial<Style>), variants: undefined }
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
	const looks = _youth(world) === "giant" ? YOUNG_TOKENS.giants : (_band(world)?.looks ?? _style(world).looks)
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

function _frost({ type, thaw, lock }: FrostParams): number {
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

function _smolder({ world, youth, thickness, rng }: SmolderParams): Record<string, number> {
	const { flood, set, heat, cover, giant, scarred } = STYLE.young
	if (youth === "giant") return { heat: rng.uniform(giant) }
	const cooled = Math.min(1, world.crusted)
	const healed = Math.min(1, (world.crusted - 1) / (scarred - 1))
	const magma = youth === "magma"
	return {
		flood: magma ? flood * Math.max(0, 1 - cooled / set) : 0,
		plates: magma ? _share(0, set, cooled) * (1 - 0.5 * _share(set, 1, cooled)) : 0,
		heat: magma ? heat.fresh + (heat.cooled - heat.fresh) * cooled : heat.scarred + (heat.old - heat.scarred) * healed,
		cover: cover.min + cover.most * thickness * (magma ? cover.fresh + (1 - cover.fresh) * cooled : cover.scarred),
	}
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
	const youth = _youth(world)
	const living = SEAFARING.has(kind)
	const thickness = CLOUDED.has(kind) ? 1 : _thickness(world)
	if (youth) Object.assign(rolled, _smolder({ world, youth, thickness, rng }))
	if (kind === "molten") {
		rolled.flood ??= 0
		rolled.plates ??= 0
	}
	const smokes = youth ? YOUNG_AIRS[ATMOSPHERE.AIRS[world.air]!] : undefined
	const smoke = youth === "giant" ? undefined : smokes?.[rng.randint({ min: 0, max: smokes.length - 1 })]
	const liquid = living ? _liquid(world) : null
	const { color: ___, air: haze, cloud, ramp, ...seas } = liquid ?? { color: "", air: tint ?? air?.color, cloud: STYLE.cloud, ramp: null }
	if (living) {
		rolled.sea = world.water
		rolled.frost = Math.max(_frost(world), rolled.rime ?? least)
		rolled.hoar = Math.min(rolled.frost, _frost({ ...world, thaw: world.surface - CLIMATE.FREEZING[WATER]! }))
		rolled.cold = _share(cold.from, cold.to, world.surface)
		rolled.cover = Math.max(hazy, rolled.cover! * thickness * (breath.least + (1 - breath.least) * _share(breath.from, breath.to, world.surface)))
	}
	return {
		pixels: _pixels(radius),
		kind,
		seed,
		dials: { ...rolled, thick: smoke ? STYLE.young.thick : clouds, iced: Number(world.frozen || (kind === "restless" && world.thaw < 0)) },
		colors: { ...colors, ...look, ...seas, ...(ramp && kind === "living" && world.type !== ARID && { ramp }), ...soot } as Colors,
		relief,
		air: air && { color: smoke?.air ?? tint ?? haze!, depth: (youth ? STYLE.young.depth : air.depth) * thickness },
		cloud: smoke?.cloud ?? cloud,
		rings: rings && { inner: rings.inner, outer: rings.outer, opacity: rings.opacity },
		locked: world.lock === TIDES.STAR,
		light,
		sunlight: world.adrift ? STYLE.star.adrift : 1,
		spin: kind === "craggy" ? (rng.random() - 0.5) * STYLE.swing : rng.random() * TAU,
		lean: (rng.random() < 0.5 ? -1 : 1) * world.tilt * DEGREE,
		nod: rings ? (rng.random() < 0.5 ? -1 : 1) * rng.uniform(ringStyle.nod) : (rng.random() - 0.5) * STYLE.nod,
	}
}

function span({ size, apart }: Collision): number {
	return ((1 + apart + size) / 2) * COLLISION_STYLE.margin
}

function impact({ collision, light, radius }: ImpactParams): Impact {
	const { partner, size, apart, angle, toward } = collision
	const reach = span(collision)
	const other = request({ world: partner, rings: null, light, radius: radius * size })
	const pixels = Math.min(COLLISION_STYLE.mostPixels, Math.round((_pixels(radius) * reach) / STYLE.reach))
	return { other, size, apart, angle, toward, reach, pixels }
}

function draw({ ctx, color, light, globe }: DrawParams): void {
	if (globe) {
		if (globe.rings) RING_ART.behind({ ctx, art: globe.rings })
		ctx.imageSmoothingQuality = "high"
		ctx.drawImage(globe.surface, -globe.reach, -globe.reach, 2 * globe.reach, 2 * globe.reach)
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

export const SURFACES = { REACH: STYLE.reach, colorOf, span, request, impact, draw }
