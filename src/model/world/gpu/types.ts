import type { World } from "@/model/world/types"

export type GpuWorld = { advance: (days: number) => Promise<void>; dispose: () => void }

export type GpuWorldParams = { world: World }
