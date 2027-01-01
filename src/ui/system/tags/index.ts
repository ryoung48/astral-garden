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
	const discs = names.map((_, entity) => entity).filter((entity) => !ENTITIES.isBelt({ system, entity }))
	for (const entity of discs) {
		const size = 2 * LAYOUT.shownRadius({ system, layout, entity, unit })
		occupied.push({ x: layout.x[entity]!, y: layout.y[entity]!, width: size, height: size })
	}
	const gap = STYLE.gapPx * unit
	const height = STYLE.heightPx * unit
	const tags: Tag[] = []
	for (const entity of discs.sort((a, b) => Number(b === selected) - Number(a === selected))) {
		const width = names[entity]!.length * STYLE.charPx * unit
		const radius = LAYOUT.shownRadius({ system, layout, entity, unit })
		const edge = entity === selected ? Math.max(radius + hitMargin, hitPx * unit) : radius
		const offset = edge + gap + height / 2
		for (const side of [-1, 1]) {
			const tag = { entity, name: names[entity]!, x: layout.x[entity]!, y: layout.y[entity]! + side * offset, width, height }
			if (occupied.some((box) => _overlaps(tag, box))) continue
			occupied.push(tag)
			tags.push(tag)
			break
		}
	}
	return tags
}

export const TAGS = { place }
