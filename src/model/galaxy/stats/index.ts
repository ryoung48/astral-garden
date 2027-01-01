import { BOUNDS } from "@/model/galaxy/bounds"
import { SHAPES } from "@/model/galaxy/shapes"
import { SIZES } from "@/model/galaxy/sizes"
import type { SizeId } from "@/model/galaxy/sizes/types"
import type { GalaxyStatsParams } from "@/model/galaxy/stats/types"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"

const LANE_STEPS = [
	"Triangulated neighbors",
	"Cut: crosses the core",
	"Cut: longer than the limit",
	"Cut: spare region bridges",
	"Cut: crowded systems",
	"Added: keep all connected",
	"Added: start systems",
]
const LANE_SIGNS = ["", "−", "−", "−", "−", "+", "+"]

function systems(id: SizeId): Stat {
	const size = SIZES.indexOf(id)
	return {
		label: "Systems",
		value: TEXT.figure(SIZES.SYSTEMS[size]!),
		inputs: [
			{ label: "Size preset", value: TEXT.capitalize(id) },
			{ label: "Preset radius", value: TEXT.round(SIZES.RADIUS[size]!) },
			{ label: "Empires", value: TEXT.figure(SIZES.START_COUNT[size]!) },
			{ label: "Longest hyperlane", value: String(SIZES.MAX_LANE_LENGTH) },
		],
	}
}

function empires(id: SizeId): Stat {
	return {
		label: "Empires",
		value: TEXT.figure(SIZES.START_COUNT[SIZES.indexOf(id)]!),
		inputs: [{ label: "Size preset", value: TEXT.capitalize(id) }],
	}
}

function galaxy({ galaxy: built, shape: shapeId, size: sizeId }: GalaxyStatsParams): Stat[] {
	const shape = SHAPES.indexOf(shapeId)
	const size = SIZES.indexOf(sizeId)
	const radiusInputs = [{ label: "Preset radius", value: TEXT.round(SIZES.RADIUS[size]!) }]
	if (SHAPES.RING_WIDTH[shape]! > 0) {
		radiusInputs.push(
			{ label: "Ring shape: empty core", value: TEXT.round(BOUNDS.coreRadius({ shape, size })) },
			{ label: "Ring offset", value: `+ ${TEXT.percent(SHAPES.RING_OFFSET[shape]!)} of preset` },
			{ label: "Ring width", value: `+ ${TEXT.percent(SHAPES.RING_WIDTH[shape]!)} of preset` },
		)
	}
	return [
		{
			label: "Hyperlanes",
			value: TEXT.figure(built.laneCount),
			inputs: LANE_STEPS.map((label, step) => ({ label, value: `${LANE_SIGNS[step]}${TEXT.figure(built.laneTally[step]!)}` })),
		},
		{ label: "Radius", value: TEXT.round(built.radius), inputs: radiusInputs },
	]
}

export const GALAXY_STATS = { systems, empires, galaxy }
