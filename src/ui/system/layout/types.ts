import type { System } from "@/model/system/types"

export type Layout = {
	count: number
	x: Float64Array
	y: Float64Array
	radius: Float64Array
	span: Float64Array
	orbit: Float64Array
	bounds: { left: number; right: number; top: number; bottom: number }
}

export type LayoutParams = { system: System; index: number }

export type ArrangeParams = { system: System; layout: Layout; entity: number; incoming: number; order: number[] }

export type FinishParams = { system: System; layout: Layout }

export type LightParams = FinishParams & { entity: number }

export type ShownParams = FinishParams & { entity: number; unit: number }

export type SharedOrbitParams = { system: System; belt: number | undefined; planet: number | undefined }
