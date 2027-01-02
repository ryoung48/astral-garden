import { STAR } from "@/model/star"
import { BELTS } from "@/model/system/belts"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { System } from "@/model/system/types"
import { RANDOM } from "@/shared/random"
import { BLACK_HOLES } from "@/ui/art/black-holes"
import { COMPACT_STARS } from "@/ui/art/compact-stars"
import { DUST_DISKS } from "@/ui/art/dust-disks"
import { ROCKS } from "@/ui/art/rocks"
import type { RockField } from "@/ui/art/rocks/types"
import { STAR_LOOK } from "@/ui/art/star-look"
import { SUNS } from "@/ui/art/suns"
import type { SunLook } from "@/ui/art/suns/types"
import { SURFACES } from "@/ui/art/surfaces"
import { TOKENS } from "@/ui/components/tokens"
import { LAYOUT } from "@/ui/system/layout"
import type { Layout } from "@/ui/system/layout/types"
import type { BeltsParams, DiscParams, Disk, PaintParams, PortraitParams, StarParams } from "@/ui/system/paint/types"

const STYLE = TOKENS.system
const TAU = 2 * Math.PI
const STAR_REACH = 2.4
const PORTRAIT_REACH = { star: 1.7, body: 1.15 }
const PORTRAIT_LIGHT = STYLE.skyglowAngle
const SPRITE_PIXELS = { min: 256, max: 2048 }
const DISK = STYLE.dustDisk
const disksByLayout = new WeakMap<Layout, Map<number, Disk>>()
const sprites = new WeakMap<System, Map<number, HTMLCanvasElement>>()

function _random({ seed, entity }: { seed: string; entity: number }): () => number {
	return RANDOM.create(RANDOM.seedToNumber(`art:${seed}:${entity}`)).random
}

function _icy(ref: EntityRef): boolean {
	return ENTITIES.isBelt(ref) && BELTS.isIcy({ belts: ref.system.belts, belt: ENTITIES.beltOf(ref) })
}

function color(ref: EntityRef): string {
	if (_icy(ref)) return STYLE.rocks.ice.color
	if (!ENTITIES.isStar(ref)) return SURFACES.colorOf(ENTITIES.worldOf(ref))
	const look = STAR_LOOK.of({ stars: ref.system.stars, star: ref.entity })
	return look === "blackHole" ? STYLE.blackHole.color : TOKENS.map.stars.colors[look]
}

function _paintStar({ ctx, system, entity, seed }: StarParams): void {
	const star = { stars: system.stars, star: entity }
	const look = STAR.isProtostar(star) ? "protostar" : STAR_LOOK.of(star)
	const params = { ctx, random: _random({ seed, entity }), color: color({ system, entity }) }
	if (look === "blackHole") BLACK_HOLES.draw(params)
	else if (COMPACT_STARS.has(look)) COMPACT_STARS.draw({ ...params, look })
	else SUNS.draw({ ...params, look: look as SunLook })
}

function _star({ ctx, system, entity, seed }: DiscParams): void {
	const { a, b } = ctx.getTransform()
	const wanted = 2 ** Math.ceil(Math.log2(2 * STAR_REACH * Math.hypot(a, b)))
	const pixels = Math.max(SPRITE_PIXELS.min, Math.min(SPRITE_PIXELS.max, wanted))
	const known = sprites.get(system) ?? new Map<number, HTMLCanvasElement>()
	sprites.set(system, known)
	let sprite = known.get(entity)
	if (!sprite || sprite.width < pixels) {
		sprite = document.createElement("canvas")
		sprite.width = pixels
		sprite.height = pixels
		const art = sprite.getContext("2d")!
		art.setTransform(pixels / 2 / STAR_REACH, 0, 0, pixels / 2 / STAR_REACH, pixels / 2, pixels / 2)
		_paintStar({ ctx: art, system, entity, seed })
		known.set(entity, sprite)
	}
	ctx.imageSmoothingQuality = "high"
	ctx.drawImage(sprite, -STAR_REACH, -STAR_REACH, 2 * STAR_REACH, 2 * STAR_REACH)
}

function _disc(params: DiscParams): void {
	const { ctx, entity, light, surfaces } = params
	if (ENTITIES.isStar(params)) _star(params)
	else SURFACES.draw({ ctx, color: color(params), light, globe: surfaces.get(entity) })
}

function _disks({ system, layout, seed }: BeltsParams): Map<number, Disk> {
	const known = disksByLayout.get(layout)
	if (known) return known
	const disks = new Map<number, Disk>()
	for (let star = 0; star < system.stars.count; star++) {
		if (!STAR.isProtostar({ stars: system.stars, star })) continue
		const around = ENTITIES.childrenOf({ system, entity: star }).filter((entity) => !ENTITIES.isStar({ system, entity }))
		const planets = around.filter((entity) => !ENTITIES.isBelt({ system, entity }))
		const radius = DISK.margin * Math.max(DISK.least, ...around.map((entity) => layout.orbit[entity]! + layout.radius[entity]! * layout.span[entity]!))
		const lanes = planets.map((entity) => ({ at: layout.orbit[entity]! / radius, half: (1.5 * layout.radius[entity]!) / radius }))
		disks.set(star, { radius, sprite: DUST_DISKS.sprite({ lanes, random: _random({ seed: `${seed}:disk`, entity: star }) }) })
	}
	disksByLayout.set(layout, disks)
	return disks
}

function _shares(ref: EntityRef) {
	const { metal, stone, carbon, ice } = ref.system.belts
	const belt = ENTITIES.beltOf(ref)
	return { metal: metal[belt]!, stone: stone[belt]!, carbon: carbon[belt]!, ice: ice[belt]! }
}

function belts({ system, layout, seed }: BeltsParams): Map<number, RockField> {
	const fields = new Map<number, RockField>()
	for (let entity = 0; entity < layout.count; entity++) {
		if (!ENTITIES.isBelt({ system, entity })) continue
		fields.set(entity, ROCKS.ring({ ..._shares({ system, entity }), random: _random({ seed, entity }), radius: layout.orbit[entity]! }))
	}
	return fields
}

function _ring({ ctx, layout, center, entity }: { ctx: CanvasRenderingContext2D; layout: PaintParams["layout"]; center: number; entity: number }): void {
	ctx.beginPath()
	ctx.arc(layout.x[center]!, layout.y[center]!, layout.orbit[entity]!, 0, TAU)
	ctx.stroke()
}

function scene({ canvas, system, layout, seed, belts: fields, surfaces, rocks, selected, camera, size, unit }: PaintParams): void {
	const ctx = canvas.getContext("2d")!
	const ratio = window.devicePixelRatio
	canvas.width = Math.round(size.width * ratio)
	canvas.height = Math.round(size.height * ratio)
	const scale = ratio / unit
	ctx.setTransform(scale, 0, 0, scale, canvas.width / 2 - camera.x * scale, canvas.height / 2 - camera.y * scale)
	const halfWidth = (size.width / 2) * unit
	const halfHeight = (size.height / 2) * unit

	for (const [star, disk] of _disks({ system, layout, seed })) {
		ctx.save()
		ctx.translate(layout.x[star]!, layout.y[star]!)
		DUST_DISKS.draw({ ctx, ...disk })
		ctx.restore()
	}
	for (let entity = 1; entity < layout.count; entity++) {
		const ref = { system, entity }
		if (ENTITIES.sharedHost(ref) !== ENTITIES.NONE) continue
		const belt = fields.get(entity)
		const center = ENTITIES.hostOf(ref)
		if (belt) {
			ctx.lineWidth = STYLE.beltWidth
			ctx.strokeStyle = STYLE.beltGlow[_icy(ref) ? "ice" : "rock"]
			_ring({ ctx, layout, center, entity })
			ctx.save()
			const x = camera.x - layout.x[center]!
			const y = camera.y - layout.y[center]!
			ctx.translate(layout.x[center]!, layout.y[center]!)
			ROCKS.draw({ ctx, field: belt, atlas: rocks, view: { left: x - halfWidth, right: x + halfWidth, top: y - halfHeight, bottom: y + halfHeight } })
			ctx.restore()
			if (entity !== selected) continue
		}
		ctx.lineWidth = unit
		ctx.strokeStyle = entity === selected ? STYLE.selectedTrack : ENTITIES.isMoon(ref) ? STYLE.moonTrack : STYLE.track
		_ring({ ctx, layout, center, entity })
	}
	for (let entity = 0; entity < layout.count; entity++) {
		const ref = { system, entity }
		if (ENTITIES.isBelt(ref)) continue
		const radius = LAYOUT.shownRadius({ system, layout, entity, unit })
		const reach = radius * (ENTITIES.isStar(ref) ? STAR_REACH : layout.span[entity]!)
		if (Math.abs(layout.x[entity]! - camera.x) > halfWidth + reach || Math.abs(layout.y[entity]! - camera.y) > halfHeight + reach) continue
		ctx.save()
		ctx.translate(layout.x[entity]!, layout.y[entity]!)
		ctx.scale(radius, radius)
		_disc({ ...ref, ctx, seed, surfaces, light: LAYOUT.lightAngle({ system, layout, entity }) })
		ctx.restore()
	}
}

function portrait({ canvas, system, entity, seed, surfaces, rocks }: PortraitParams): void {
	const ctx = canvas.getContext("2d")!
	const ref = { system, entity }
	const half = canvas.width / 2
	const scale = half / (ENTITIES.isStar(ref) ? PORTRAIT_REACH.star : PORTRAIT_REACH.body * LAYOUT.span(ref))
	ctx.resetTransform()
	ctx.clearRect(0, 0, canvas.width, canvas.height)
	ctx.setTransform(scale, 0, 0, scale, half, half)
	if (ENTITIES.isBelt(ref)) ROCKS.specimen({ ctx, atlas: rocks, ..._shares(ref), random: _random({ seed, entity }), radius: 1 })
	else _disc({ ...ref, ctx, seed, surfaces, light: PORTRAIT_LIGHT })
}

export const SYSTEM_PAINT = { belts, scene, portrait, color }
