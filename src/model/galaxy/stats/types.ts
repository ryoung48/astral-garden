import type { ShapeId } from "@/model/galaxy/shapes/types"
import type { SizeId } from "@/model/galaxy/sizes/types"
import type { Galaxy } from "@/model/galaxy/types"

export type GalaxyStatsParams = { galaxy: Galaxy; shape: ShapeId; size: SizeId }
