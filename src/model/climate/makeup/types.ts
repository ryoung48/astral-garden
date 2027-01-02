import type { Rng } from "@/shared/random/types"

export type Makeup = { code: number; liquid: number; chemistry: number; crust: number }

export type MakeupParams = { rng: Rng; type: number; size: number; zone: number; spectral: number; home?: boolean; chlorinated?: boolean | undefined }

export type ColdParams = Pick<MakeupParams, "rng" | "zone"> & { shift: number; wettest: number }

export type AirParams = Pick<MakeupParams, "rng" | "size"> & { chemistry: number }
