import { HABITABILITY } from "@/model/habitability"
import { DEPOSITS } from "@/model/system/deposits"
import type { Resource } from "@/model/system/deposits/catalog/types"
import type { EntityRef } from "@/model/system/entities/types"
import { NATIVES } from "@/model/system/natives"
import { SURVEY } from "@/model/system/survey"
import { TEXT } from "@/shared/text"
import type { DrawParams, Entry, WorldCounts, YieldRow } from "@/ui/art/resources/types"
import { STAT_COLOR } from "@/ui/components/stat-color"
import { TOKENS } from "@/ui/components/tokens"

const STYLE = TOKENS.yields
const PATHS: Record<Resource, string> = {
	energy: "M13 2 L5 13 H11 L10 22 L19 10 H13 Z",
	minerals: "M7 4 H17 L21 9 L12 21 L3 9 Z M3 9 H21 M8 9 L10 4 M16 9 L14 4 M8 9 L12 21 M16 9 L12 21",
	food: "M12 21 V9 M12 9 C8 9 6 6 6 3 C10 3 12 5 12 9 M12 12 C16 12 18 9 18 6 C14 6 12 8 12 12 M12 16 C9 16 7 14 7 11 C10 11 12 13 12 16",
	"exotic gas": "M12 2 C13 7 7 8 9 13 Q6 12 6 9 C1 16 6 22 12 22 C19 22 23 14 17 8 Q17 11 15 12 Q17 6 12 2 Z M12 15 Q8 20 12 22 Q16 20 12 15 Z",
	"rare crystals": "M12 2 L18 7.5 V16.5 L12 22 L6 16.5 V7.5 Z M12 7.5 L15 10.5 V14 L12 17 L9 14 V10.5 Z M8.5 9 V15",
	"volatile motes":
		"M9 11 A3 3 0 1 0 9 17 A3 3 0 1 0 9 11 Z M16 5 A2 2 0 1 0 16 9 A2 2 0 1 0 16 5 Z M17 14 A1.5 1.5 0 1 0 17 17 A1.5 1.5 0 1 0 17 14 Z M4 5 L6 7 M11 3 V6 M2 14 H4 M20 10 L22 9 M13 20 L14 22",
	zro: "M12 2 C9 7 5 11 5 15 A7 7 0 0 0 19 15 C19 11 15 7 12 2 Z M12 18 A3 3 0 1 1 15 15 A1.5 1.5 0 1 1 12 15",
	"physics research": "M12 3 A4 9 0 1 0 12 21 A4 9 0 1 0 12 3 M3 12 A9 4 0 1 0 21 12 A9 4 0 1 0 3 12 M11 12 H13",
	"society research": "M8 5 A3 3 0 1 0 8 11 A3 3 0 1 0 8 5 M16 7 A2.5 2.5 0 1 0 16 12 A2.5 2.5 0 1 0 16 7 M3 20 C3 15 13 15 13 20 M13 20 C13 16 21 16 21 20",
	"engineering research":
		"M10.5 2 H13.5 L14 4.6 L15.8 5.4 L18 4 L20 6 L18.6 8.2 L19.4 10 L22 10.5 V13.5 L19.4 14 L18.6 15.8 L20 18 L18 20 L15.8 18.6 L14 19.4 L13.5 22 H10.5 L10 19.4 L8.2 18.6 L6 20 L4 18 L5.4 15.8 L4.6 14 L2 13.5 V10.5 L4.6 10 L5.4 8.2 L4 6 L6 4 L8.2 5.4 L10 4.6 Z M12 8.6 A3.4 3.4 0 1 0 12 15.4 A3.4 3.4 0 1 0 12 8.6 Z",
}
const WORLD = "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M3 9L8 10L11 13L9 16L10 21 M14 3L13 7L18 10L22 9 M21 14L17 13L14 16L16 21"
const NATIVE_PATHS: Record<(typeof NATIVES.KINDS)[number], string> = {
	primitives: "M2 20L12 4L22 20Z M9 20L12 14L15 20 M9 2L14 8 M15 2L10 8",
	"pre-sapients":
		"M12 12C9 12 6 16 6 18.5C6 22 9.5 21 12 21C14.5 21 18 22 18 18.5C18 16 15 12 12 12Z M4.5 9A2 2.5 0 1 0 4.5 14A2 2.5 0 1 0 4.5 9 M9 3A2 2.5 0 1 0 9 8A2 2.5 0 1 0 9 3 M15 3A2 2.5 0 1 0 15 8A2 2.5 0 1 0 15 3 M19.5 9A2 2.5 0 1 0 19.5 14A2 2.5 0 1 0 19.5 9",
}
const SHAPES = new Map<string, Path2D>()

function _line(entries: Entry[]): YieldRow | null {
	let width: number = STYLE.gapPx
	const items = entries.flatMap(({ amount, ...item }) => {
		if (amount === 0) return []
		const value = String(amount)
		const digits = value.length * STYLE.digitPx
		const x = width
		width += STYLE.iconPx + STYLE.iconGapPx + digits + STYLE.gapPx
		return [{ ...item, value, x, center: x + STYLE.iconPx + STYLE.iconGapPx + digits / 2 }]
	})
	return items.length > 0 ? { items, width } : null
}

function _worlds(counts: ArrayLike<number>): Entry[] {
	return Array.from(counts, (amount, at) => ({
		path: WORLD,
		color: STAT_COLOR.css({ scale: "habitability", at: at + 1 }),
		label: `Worlds at habitability ${at + 1}`,
		amount,
	})).reverse()
}

function _natives(counts: ArrayLike<number>): Entry[] {
	return NATIVES.KINDS.map((kind, at) => ({ path: NATIVE_PATHS[kind], color: STYLE.native, label: TEXT.capitalize(kind), amount: counts[at]! }))
}

function _resources(amounts: ArrayLike<number>): Entry[] {
	return DEPOSITS.RESOURCES.map((resource, at) => ({
		path: PATHS[resource],
		color: STAT_COLOR.css({ scale: "resource", at }),
		label: TEXT.capitalize(resource),
		amount: amounts[at]!,
	}))
}

function row(amounts: ArrayLike<number>): YieldRow | null {
	return _line(_resources(amounts))
}

function worlds({ scores, natives }: WorldCounts): YieldRow | null {
	return _line([..._worlds(scores), ..._natives(natives)])
}

function body(ref: EntityRef): YieldRow | null {
	const score = SURVEY.habitability(ref)
	const native = NATIVES.kindOf(ref)
	const shown = native === NATIVES.PRIMITIVES ? 0 : Math.min(score, HABITABILITY.BASE)
	const scores = Array.from({ length: HABITABILITY.BASE }, (_, at) => Number(at + 1 === shown))
	const natives = NATIVES.KINDS.map((_, kind) => Number(kind === native))
	return _line([..._worlds(scores), ..._natives(natives), ...(DEPOSITS.isHabitable(ref) ? [] : _resources(DEPOSITS.of(ref)))])
}

function _shape(path: string): Path2D {
	const known = SHAPES.get(path)
	if (known) return known
	const shape = new Path2D(path)
	SHAPES.set(path, shape)
	return shape
}

function draw({ ctx, row: { items, width }, x, y, font }: DrawParams): void {
	const { heightPx, iconPx, textPx, radiusPx, grid, stroke, back, ink } = STYLE
	ctx.save()
	ctx.translate(x, y)
	ctx.fillStyle = back
	ctx.beginPath()
	ctx.roundRect(0, 0, width, heightPx, radiusPx)
	ctx.fill()
	ctx.fillStyle = ink
	ctx.font = `${textPx}px ${font}`
	ctx.textAlign = "center"
	ctx.textBaseline = "middle"
	for (const { value, center } of items) ctx.fillText(value, center, heightPx / 2)
	ctx.lineWidth = stroke
	ctx.lineJoin = "round"
	ctx.lineCap = "round"
	for (const { path, color, x: left } of items) {
		ctx.save()
		ctx.translate(left, (heightPx - iconPx) / 2)
		ctx.scale(iconPx / grid, iconPx / grid)
		ctx.strokeStyle = color
		ctx.stroke(_shape(path))
		ctx.restore()
	}
	ctx.restore()
}

export const RESOURCE_ART = { row, worlds, body, draw }
