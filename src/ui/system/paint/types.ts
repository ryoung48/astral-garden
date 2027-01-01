import type { EntityRef } from "@/model/system/entities/types"
import type { System } from "@/model/system/types"
import type { Atlas, RockField } from "@/ui/art/rocks/types"
import type { Surfaces } from "@/ui/art/surfaces/types"
import type { Layout } from "@/ui/system/layout/types"
import type { Camera, Size } from "@/ui/system/types"

export type BeltsParams = { system: System; layout: Layout; seed: string }

export type DiscParams = EntityRef & { ctx: CanvasRenderingContext2D; seed: string; surfaces: Surfaces; light: number }

export type Disk = { radius: number; sprite: HTMLCanvasElement }

export type PaintParams = BeltsParams & {
	canvas: HTMLCanvasElement
	belts: Map<number, RockField>
	surfaces: Surfaces
	rocks: Atlas
	selected: number
	camera: Camera
	size: Size
	unit: number
}

export type PortraitParams = EntityRef & { canvas: HTMLCanvasElement; seed: string; surfaces: Surfaces; rocks: Atlas }

export type StarParams = Omit<DiscParams, "surfaces" | "light">
