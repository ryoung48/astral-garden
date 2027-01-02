import type { EntityRef, World } from "@/model/system/entities/types"
import type { SUBCLASSES } from "@/model/system/subclass/catalog"

export type SubclassName = keyof typeof SUBCLASSES.NOTES

export type Subclass = { name: SubclassName; note: string }

export type Subject = World & {
	ref: EntityRef
	moon: boolean
	liquid: number
	thickness: number
	zone: number
	eccentricity: number
	stress: number
}

export type Rule = (subject: Subject) => SubclassName | null

export type MakeupNames = { metal: SubclassName; rock: SubclassName; carbon: SubclassName; ice: SubclassName }

export type SeaNames = { water: SubclassName; ammonia: SubclassName; methane: SubclassName }

export type CycleNames = { quiet: SubclassName; between: SubclassName; active: SubclassName }
