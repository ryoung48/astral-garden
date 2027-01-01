import type { Stat } from "@/shared/stat/types"

export type ClimateShare = Stat & { zone: number; share: number }

export type ClimateBar = { label: "Land" | "Sea"; shares: ClimateShare[] }
