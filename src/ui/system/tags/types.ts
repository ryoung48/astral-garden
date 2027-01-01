import type { System } from "@/model/system/types"
import type { Layout } from "@/ui/system/layout/types"

export type Box = { x: number; y: number; width: number; height: number }

export type Tag = Box & { entity: number; name: string }

export type TagParams = { system: System; layout: Layout; names: string[]; selected: number; unit: number }
