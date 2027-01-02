import { DEPOSITS } from "@/model/system/deposits"
import type { Resource } from "@/model/system/deposits/catalog/types"
import { TEXT } from "@/shared/text"
import type { DrawParams, YieldRow } from "@/ui/art/resources/types"
import { STAT_COLOR } from "@/ui/components/stat-color"
import { TOKENS } from "@/ui/components/tokens"

const STYLE = TOKENS.yields
const PATHS: Record<Resource, string> = {
	energy: "M9 1.500 3.500 9H8l-1 5.500L12.500 7H8z",
	minerals: "M1.500 12.500 4 6.500 8.500 3.500 12.500 6.500 14.500 12.500zM4 6.500 7.500 8.500 12.500 6.500M7.500 8.500l-1 4",
	food: "M3 13C3 6 7 3 13 3c0 6-3 10-10 10zM3 13l6-6",
	"exotic gas": "M2 6h7a2 2 0 1 0-2-2M2 9h10a2 2 0 1 1-2 2M2 12h4",
	"rare crystals": "M8 1.500 11.500 5.500v5L8 14.500 4.500 10.500v-5zM4.500 5.500 8 7.500 11.500 5.500M8 7.500v7",
	"volatile motes":
		"M8 5.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M8 1.500V3M8 13v1.500M1.500 8H3M13 8h1.500M3.400 3.400l1 1M11.600 11.600l1 1M12.600 3.400l-1 1M4.400 11.600l-1 1",
	zro: "M3 2.500v3a5 5 0 0 0 10 0v-3M8 1.500v13M5.500 14.500h5",
	"physics research":
		"M3.400 3.400A6.500 2.600 45 1 0 12.600 12.600 6.500 2.600 45 1 0 3.400 3.400M12.600 3.400A6.500 2.600 -45 1 0 3.400 12.600 6.500 2.600 -45 1 0 12.600 3.400",
	"society research": "M8 2a2.700 2.700 0 1 0 0 5.400A2.700 2.700 0 0 0 8 2M2.500 14c0-5.500 11-5.500 11 0z",
	"engineering research": "M5 2.500h6L14.500 8 11 13.500H5L1.500 8zM8 5.700a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600",
}
const SHAPES = new Map<string, Path2D>()

function row(amounts: ArrayLike<number>): YieldRow | null {
	let width: number = STYLE.gapPx
	const items = DEPOSITS.RESOURCES.flatMap((resource, at) => {
		if (!amounts[at]) return []
		const value = String(amounts[at])
		const digits = value.length * STYLE.digitPx
		const x = width
		width += STYLE.iconPx + STYLE.iconGapPx + digits + STYLE.gapPx
		const center = x + STYLE.iconPx + STYLE.iconGapPx + digits / 2
		return [{ path: PATHS[resource], color: STAT_COLOR.css({ scale: "resource", at }), label: TEXT.capitalize(resource), value, x, center }]
	})
	return items.length > 0 ? { items, width } : null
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

export const RESOURCE_ART = { row, draw }
