import type { Catalog } from "@/model/catalog/types"
import type { Galaxy } from "@/model/galaxy/types"
import type { Language } from "@/model/language/types"
import type { System } from "@/model/system/types"
import type { Snapshot } from "@/model/world/types"

export type Naming = { seed: string; catalog: Catalog; languages: Language[]; nations: string[] }

export type CreateParams = { galaxy: Galaxy; seed: string }

export type NationRef = { naming: Naming; nation: number }

export type SystemRef = { naming: Naming; snapshot: Snapshot | null; system: number }

export type BodiesParams = { naming: Naming; nation: number; system: number; title: string; bodies: System }

export type CatalogStatParams = SystemRef & { bodies: System; entity: number }
