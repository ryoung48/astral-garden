import type { EntityRef } from "@/model/system/entities/types"
import type { System } from "@/model/system/types"
import type { Giants } from "@/ui/art/giants/types"
import type { RockField } from "@/ui/art/rocks/types"
import type { Layout } from "@/ui/system/layout/types"
import type { Camera, Size } from "@/ui/system/types"

export type BeltsParams = { system: System; layout: Layout; seed: string }

export type DiscParams = EntityRef & { ctx: CanvasRenderingContext2D; seed: string; giants: Giants; light: number }

export type PaintParams = BeltsParams & {
	canvas: HTMLCanvasElement
	belts: Map<number, RockField>
	giants: Giants
	selected: number
	camera: Camera
	size: Size
	unit: number
}

export type PortraitParams = EntityRef & { canvas: HTMLCanvasElement; seed: string; giants: Giants }
