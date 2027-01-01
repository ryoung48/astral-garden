import type { Bodies } from "@/model/system/bodies/types"
import type { Conditions } from "@/model/system/conditions/types"

type ConditionRow = { worlds: Conditions & Pick<Bodies, "kind" | "mass" | "diameter">; row: number }

export type AirParams = {
	worlds: Conditions & Pick<Bodies, "type" | "diameter" | "mass">
	row: number
	warmth: number
	age: number
}

export type TemperatureParams = ConditionRow & { warmth: number; adrift: boolean }

export type InsideParams = ConditionRow & { warmth: number }
