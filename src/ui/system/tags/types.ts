import type { System } from "@/model/system/types"
import type { Box } from "@/shared/box/types"
import type { YieldRow } from "@/ui/art/resources/types"
import type { Layout } from "@/ui/system/layout/types"

export type Tag = Box & { entity: number; name: string }

export type Badge = Box & { entity: number; row: YieldRow }

export type Tags = { names: Tag[]; badges: Badge[] }

export type TagParams = { system: System; layout: Layout; names: string[]; rows: (YieldRow | null)[]; selected: number; unit: number }
