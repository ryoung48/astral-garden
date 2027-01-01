import type { Pieces } from "@/model/continents/types"
import type { EntityRef } from "@/model/system/entities/types"
import type { Tide } from "@/model/system/survey/types"

export type ShapeParams = { land: Pieces; sea: Pieces; water: number }

export type RaiserParams = { ref: EntityRef; entity: number }

export type TidesParams = { ref: EntityRef; tides: Tide[]; surge: number }
