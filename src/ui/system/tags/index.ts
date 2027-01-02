import { ENTITIES } from "@/model/system/entities"
import { BOX } from "@/shared/box"
import type { Box } from "@/shared/box/types"
import { TOKENS } from "@/ui/components/tokens"
import { LAYOUT } from "@/ui/system/layout"
import type { TagParams, Tags } from "@/ui/system/tags/types"

const { label: STYLE, hitMargin, hitPx } = TOKENS.system
const { heightPx: badgePx } = TOKENS.yields

function place({ system, layout, names, rows, selected, unit }: TagParams): Tags {
	const occupied: Box[] = []
	const asteroids: Box[] = []
	const discs = names.map((_, entity) => entity).filter((entity) => !ENTITIES.isBelt({ system, entity }))
	for (const entity of discs) {
		const size = 2 * LAYOUT.shownRadius({ system, layout, entity, unit })
		const boxes = ENTITIES.isAsteroid({ system, entity }) ? asteroids : occupied
		boxes.push({ x: layout.x[entity]!, y: layout.y[entity]!, width: size, height: size })
	}
	const gap = STYLE.gapPx * unit
	const edgeOf = (entity: number) => {
		const radius = LAYOUT.shownRadius({ system, layout, entity, unit })
		return gap + (entity === selected ? Math.max(radius + hitMargin, hitPx * unit) : radius)
	}
	const rank = (entity: number) => {
		const ref = { system, entity }
		if (entity === selected) return 0
		if (ENTITIES.isStar(ref) || ENTITIES.isRogue(ref)) return 1
		return ENTITIES.isAsteroid(ref) ? 3 : 2
	}
	const tags: Tags = { names: [], badges: [] }
	const settle = ({ entity, width, height, spots }: { entity: number; width: number; height: number; spots: number[] }) => {
		const blocking = rank(entity) < 2 ? occupied : [...occupied, ...asteroids]
		const box = spots
			.map((offset) => ({ x: layout.x[entity]!, y: layout.y[entity]! + offset, width, height }))
			.find((spot) => !blocking.some((other) => BOX.overlaps(spot, other)))
		if (box) occupied.push(box)
		return box
	}
	discs.sort((a, b) => rank(a) - rank(b))
	const height = STYLE.heightPx * unit
	const addName = (entity: number) => {
		const count = rank(entity) < 2 ? STYLE.keyRows : 1
		const spots = Array.from({ length: 2 * count }, (_, spot) => (spot % 2 ? 1 : -1) * (edgeOf(entity) + height * (0.5 + Math.floor(spot / 2))))
		const box = settle({ entity, width: names[entity]!.length * STYLE.charPx * unit, height, spots })
		if (box) tags.names.push({ ...box, entity, name: names[entity]! })
	}
	const addBadge = (entity: number) => {
		const row = rows[entity]
		if (!row) return
		const offset = edgeOf(entity) + (badgePx * unit) / 2
		const box = settle({ entity, width: row.width * unit, height: badgePx * unit, spots: [offset, -offset] })
		if (box) tags.badges.push({ ...box, entity, row })
	}
	const key = discs.filter((entity) => rank(entity) < 2)
	const rest = discs.slice(key.length)
	key.forEach(addName)
	key.forEach(addBadge)
	rest.forEach(addBadge)
	rest.forEach(addName)
	return tags
}

export const TAGS = { place }
