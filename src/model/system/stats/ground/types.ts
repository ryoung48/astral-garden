import type { Pieces } from "@/model/continents/types"
import type { CountParams } from "@/shared/text/types"

export type ShapeParams = { land: Pieces; sea: Pieces; water: number }

type Names = Omit<CountParams, "count">

export type PiecesParams = { pieces: Pieces; names: { major: Names; minor: Names; small: string } }
