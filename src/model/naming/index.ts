import { CATALOG } from "@/model/catalog"
import { CLAIM } from "@/model/claim"
import { LANGUAGE } from "@/model/language"
import { LANGUAGE_FAMILIES } from "@/model/language/families"
import type { BodiesParams, CatalogStatParams, CreateParams, Naming, NationRef, SystemRef } from "@/model/naming/types"
import { STAR } from "@/model/star"
import { ENTITIES } from "@/model/system/entities"
import type { System } from "@/model/system/types"
import type { Stat } from "@/shared/stat/types"

const MOST_PEERS = 8

function create({ galaxy, seed }: CreateParams): Naming {
	const families = LANGUAGE_FAMILIES.assign({ ...galaxy, seed })
	const peers = new Uint16Array(LANGUAGE_FAMILIES.FAMILIES.length)
	const shares = Uint16Array.from(families, (family) => peers[family]!++)
	const languages = Array.from(families, (family, nation) =>
		LANGUAGE.create({ seed, nation, family, peers: Math.min(MOST_PEERS, peers[family]!), share: shares[nation]! % MOST_PEERS }),
	)
	const taken = new Set<string>()
	return { seed, catalog: CATALOG.create(galaxy), languages, nations: languages.map((language) => LANGUAGE.realm({ language, taken })) }
}

function nation({ naming, nation: index }: NationRef): string {
	return naming.nations[index]!
}

function claimant({ snapshot, system }: SystemRef): number {
	return snapshot?.owner[system] ?? CLAIM.NONE
}

function owner(ref: SystemRef): string {
	const index = claimant(ref)
	return index === CLAIM.NONE ? "Unclaimed" : nation({ naming: ref.naming, nation: index })
}

function system(ref: SystemRef): string {
	const index = claimant(ref)
	if (index === CLAIM.NONE) return CATALOG.designation({ catalog: ref.naming.catalog, system: ref.system })
	return LANGUAGE.word({ language: ref.naming.languages[index]!, index: ref.snapshot!.order[ref.system]! })
}

function bodies({ naming, nation: index, system: at, title, bodies: found }: BodiesParams): System {
	if (index === CLAIM.NONE) return found
	const count = ENTITIES.count(found)
	const words = LANGUAGE.local({ language: naming.languages[index]!, seed: `bodies:${naming.seed}:${at}`, count, avoid: title })
	const names = words.map((word, entity) => {
		if (entity === STAR.PRIMARY) return title
		return ENTITIES.isBelt({ system: found, entity }) ? `${word} Belt` : word
	})
	return { ...found, names }
}

function catalog({ bodies, entity, ...ref }: CatalogStatParams): Stat {
	const entry = { catalog: ref.naming.catalog, system: ref.system }
	return {
		label: "Catalog",
		value: ENTITIES.designation({ system: bodies, entity, within: CATALOG.designation(entry) }),
		inputs: [...CATALOG.inputs(entry), { label: "Named by", value: claimant(ref) === CLAIM.NONE ? "Not discovered yet" : owner(ref) }],
	}
}

export const NAMING = { create, nation, claimant, owner, system, bodies, catalog }
