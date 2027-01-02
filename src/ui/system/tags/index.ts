import { ENTITIES } from "@/model/system/entities"
import { TOKENS } from "@/ui/components/tokens"
import { LAYOUT } from "@/ui/system/layout"
import type { Box, Tag, TagParams } from "@/ui/system/tags/types"

const { label: STYLE, hitMargin, hitPx } = TOKENS.system

function _overlaps(a: Box, b: Box): boolean {
	return 2 * Math.abs(a.x - b.x) < a.width + b.width && 2 * Math.abs(a.y - b.y) < a.height + b.height
}

function place({ system, layout, names, selected, unit }: TagParams): Tag[] {
	const occupied: Box[] = []
	const asteroids: Box[] = []
	const discs = names.map((_, entity) => entity).filter((entity) => !ENTITIES.isBelt({ system, entity }))
	for (const entity of discs) {
		const size = 2 * LAYOUT.shownRadius({ system, layout, entity, unit })
		const boxes = ENTITIES.isAsteroid({ system, entity }) ? asteroids : occupied
		boxes.push({ x: layout.x[entity]!, y: layout.y[entity]!, width: size, height: size })
	}
	const gap = STYLE.gapPx * unit
	const height = STYLE.heightPx * unit
	const tags: Tag[] = []
	const rank = (entity: number) => {
		const ref = { system, entity }
		if (entity === selected) return 0
		if (ENTITIES.isStar(ref) || ENTITIES.isRogue(ref)) return 1
		return ENTITIES.isAsteroid(ref) ? 3 : 2
	}
	for (const entity of discs.sort((a, b) => rank(a) - rank(b))) {
		const width = names[entity]!.length * STYLE.charPx * unit
		const radius = LAYOUT.shownRadius({ system, layout, entity, unit })
		const edge = entity === selected ? Math.max(radius + hitMargin, hitPx * unit) : radius
		const rows = rank(entity) < 2 ? STYLE.keyRows : 1
		const blocking = rank(entity) < 2 ? occupied : [...occupied, ...asteroids]
		const spots = Array.from({ length: 2 * rows }, (_, spot) => (spot % 2 ? 1 : -1) * (edge + gap + height * (0.5 + Math.floor(spot / 2))))
		const tag = spots
			.map((offset) => ({ entity, name: names[entity]!, x: layout.x[entity]!, y: layout.y[entity]! + offset, width, height }))
			.find((spot) => !blocking.some((box) => _overlaps(spot, box)))
		if (!tag) continue
		occupied.push(tag)
		tags.push(tag)
	}
	return tags
}

export const TAGS = { place }
