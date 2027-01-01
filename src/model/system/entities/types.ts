import type { System } from "@/model/system/types"

export type EntityRef = { system: System; entity: number }

export type World = { type: number; kind: number; diameter: number; mass: number; kelvin: number; zone: number; frozen: boolean }

export type Sun = { mass: number; luminosity: number; axis: number }

export type DesignationParams = EntityRef & { within: string }
