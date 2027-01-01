import type { ShapeId } from "@/model/galaxy/shapes/types"

export const SHAPE_LABELS: Record<ShapeId, string> = {
	spiral_2: "2 arms",
	spiral_3: "3 arms",
	spiral_4: "4 arms",
	spiral_6: "6 arms",
	elliptical: "Elliptical",
	ring: "Ring",
	bar: "Barred",
	cartwheel: "Cartwheel",
	spoked: "Spoked",
	starburst: "Starburst",
}

export const shapeTitle = (shape: ShapeId) => (shape.startsWith("spiral") ? SHAPE_LABELS[shape].replace(" arms", "-arm spiral") : SHAPE_LABELS[shape])
