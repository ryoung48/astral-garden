import type { Pieces } from "@/model/continents/types"
import type { EntityRef } from "@/model/system/entities/types"
import type { Quakes, Tide } from "@/model/system/survey/types"
import type { CountParams } from "@/shared/text/types"

export type ShapeParams = { land: Pieces; sea: Pieces; water: number }

type Names = Omit<CountParams, "count">

export type PiecesParams = { pieces: Pieces; names: { major: Names; minor: Names; small: string } }

export type QuakesParams = { ref: EntityRef; quakes: Quakes }

export type RaiserParams = { ref: EntityRef; entity: number }

export type TidesParams = { ref: EntityRef; tides: Tide[]; surge: number }
