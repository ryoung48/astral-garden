import { PLANET } from "@/model/planet"
import type { World } from "@/model/system/entities/types"
import { RANDOM } from "@/shared/random"
import type { DrawParams, PlanetLook, RequestParams, Style } from "@/ui/art/surfaces/types"
import { TOKENS } from "@/ui/components/tokens"
import type { SurfaceParams } from "@/ui/workers/surfaces/types"

const { planets, giants, surface: STYLE, planetShadow } = TOKENS.system
const STYLES = planets satisfies Record<PlanetLook, object> as Record<PlanetLook, Style>
const CLOUD_MAPS = 2
const TAU = 2 * Math.PI

function _variant(world: World): number {
	return Math.floor(world.diameter) % STYLES[PLANET.TYPES[world.type]!].maps
}

function colorOf(world: World): string {
	const look = PLANET.TYPES[world.type]!
	return look === "jovian" ? giants[_variant(world)]! : STYLES[look].color
}

function request({ world, light, radius }: RequestParams): SurfaceParams {
	const look = PLANET.TYPES[world.type]!
	const { maps, finish, relief, clouds, air, depth, locked } = STYLES[look]
	const rng = RANDOM.create(Math.floor(world.diameter * 97 + world.mass * 1e6))
	const vary = () => 1 + (rng.random() - 0.5) * STYLE.variety
	return {
		pixels: STYLE.pixels.find(({ upTo }) => radius <= upTo)!.size,
		map: maps > 1 ? `${look}-${_variant(world)}` : look,
		finish,
		relief,
		clouds: clouds > 0 ? { map: `clouds-${rng.randint({ min: 0, max: CLOUD_MAPS - 1 })}`, cover: clouds, spin: rng.random() * TAU } : null,
		air: air ? { color: air, depth } : null,
		locked,
		light,
		spin: rng.random() * TAU,
		lean: (rng.random() - 0.5) * STYLE.lean,
		nod: (rng.random() - 0.5) * STYLE.nod,
		tint: [vary(), vary(), vary()],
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
