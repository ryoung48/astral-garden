import type { Bodies } from "@/model/system/bodies/types"
import type { Conditions } from "@/model/system/conditions/types"
import type { Stat } from "@/shared/stat/types"

export type ConditionRow = { worlds: Conditions; row: number }

export type AirParams = {
	worlds: Conditions & Pick<Bodies, "type" | "diameter" | "mass">
	row: number
	warmth: number
	age: number
}

export type TemperatureParams = ConditionRow & { warmth: number; eccentricity: number }

export type ConditionStats = { temperature: Stat; air: Stat; water: Stat }
