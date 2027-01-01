import type { Galaxy } from "@/model/galaxy/types"

export type Catalog = { degrees: Uint16Array; percent: Uint8Array; shared: Uint16Array }

export type CatalogRef = { catalog: Catalog; system: number }

export type CatalogSource = Pick<Galaxy, "positions" | "radius">
