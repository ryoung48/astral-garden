import type { Pieces } from "@/model/continents/types"
import type { DesignationParams } from "@/model/system/entities/types"
import type { Tide } from "@/model/system/survey/types"

export type ShapeParams = { land: Pieces; sea: Pieces; water: number }

export type RaiserParams = { ref: DesignationParams; entity: number }

export type TidesParams = { ref: DesignationParams; tides: Tide[]; surge: number }
