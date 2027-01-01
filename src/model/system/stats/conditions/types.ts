import type { Conditions } from "@/model/system/conditions/types"

export type ConditionRow = { worlds: Conditions; row: number }

export type DayParams = { day: number; tilt: number; year: number }

export type SpinParams = ConditionRow & { years: number; moon: boolean; distance: number; diameter: number; eccentricity: number; age: number }

export type LifeParams = ConditionRow & { age: number }

export type TemperatureParams = ConditionRow & { kelvin: number }
