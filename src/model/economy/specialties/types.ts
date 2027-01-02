import type { Rules } from "@/model/economy/rules/types"
import type { Economy } from "@/model/economy/types"

export type ReviewParams = { economy: Economy; nation: number }

export type GainParams = { economy: Economy; colony: number; specialty: number }

export type BonusParams = { rules: Rules; specialty: number }

export type FavorsParams = { specialty: number; ware: number }
