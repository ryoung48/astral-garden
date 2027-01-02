import type { Sunlight } from "@/model/climate/types"

export type Stage = Pick<Sunlight, "age" | "protostar" | "primordial">
