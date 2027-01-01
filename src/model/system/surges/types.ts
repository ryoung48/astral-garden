import type { Bodies } from "@/model/system/bodies/types"
import type { Moons } from "@/model/system/moons/types"

export type SurgeParams = {
	bodies: Bodies
	moons: Moons
	body: number
	moon: number
	firstMoon: number
	endMoon: number
	axis: number
	hostMass: number
}

export type RaiseParams = { raiserMass: number; distance: number }

export type Visit = (surge: { source: number; row: number; meters: number }) => void

export type FacingParams = Pick<SurgeParams, "bodies" | "moons" | "body" | "firstMoon" | "endMoon">
