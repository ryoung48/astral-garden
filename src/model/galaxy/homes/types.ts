import type { Grid } from "@/model/galaxy/placement/grid/types"
import type { GalaxyRef, Positions } from "@/model/galaxy/types"
import type { Rng } from "@/shared/random/types"

export type HomesParams = GalaxyRef & { points: Positions; rng: Rng }

export type Clusters = { offset: Int32Array; members: Int32Array }

export type PickParams = HomesParams & { members: Int32Array; taken: Grid; isHome: Uint8Array }

export type NearestParams = { points: Positions; system: number; homes: Int32Array }
