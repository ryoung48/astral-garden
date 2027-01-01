import type { Naming } from "@/model/naming/types"
import type { System, SystemRef } from "@/model/system/types"
import type { Snapshot } from "@/model/world/types"
import type { Atlas } from "@/ui/art/rocks/types"
import type { Surfaces } from "@/ui/art/surfaces/types"
import type { Layout } from "@/ui/system/layout/types"

export type SystemScreenProps = SystemRef & { entity: number; naming: Naming; snapshot: Snapshot | null; transport: React.ReactNode; onBack: () => void }

export type SceneProps = {
	system: System
	layout: Layout
	seed: string
	surfaces: Surfaces
	rocks: Atlas
	selected: number
	onSelect: (entity: number) => void
}

export type Size = { width: number; height: number }

export type Camera = { x: number; y: number; zoom: number }

export type CameraHandle = {
	plot: React.RefObject<HTMLDivElement | null>
	frame: React.RefObject<HTMLDivElement | null>
	size: Size
	camera: Camera
	eye: Camera
	unit: number
	zoomBy: (direction: 1 | -1) => void
	pan: (movement: { x: number; y: number }) => void
	focus: (entity: number) => void
	reset: () => void
}

export type InspectorTab = "details" | "bodies"

export type SurfacesParams = Pick<SceneProps, "system" | "layout" | "selected">
