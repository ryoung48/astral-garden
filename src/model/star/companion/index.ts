import type { CompanionParams, CompanionType, MethodParams, ParentParams } from "@/model/star/companion/types"
import { REMNANT } from "@/model/star/remnant"
import { SPECTRUM } from "@/model/star/spectrum"
import type { StarType } from "@/model/star/spectrum/types"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"

const OTHER = 0
const UNRELATED = 1
const LESSER = 2
const SIBLING = 3
const TWIN = 4
const WIDE_METHODS = Uint8Array.of(OTHER, OTHER, UNRELATED, UNRELATED, UNRELATED, LESSER, LESSER, SIBLING, SIBLING, TWIN, TWIN)
const CLOSE_METHODS = Uint8Array.of(OTHER, OTHER, UNRELATED, UNRELATED, LESSER, LESSER, SIBLING, SIBLING, TWIN, TWIN, TWIN)
const REMNANT_METHODS = Uint8Array.of(OTHER, OTHER, UNRELATED, UNRELATED, UNRELATED, UNRELATED, UNRELATED, LESSER, LESSER, TWIN, TWIN)
const OTHER_TYPES = Uint8Array.of(
	SPECTRUM.NEUTRON_STAR,
	SPECTRUM.WHITE_DWARF,
	SPECTRUM.WHITE_DWARF,
	SPECTRUM.WHITE_DWARF,
	SPECTRUM.WHITE_DWARF,
	SPECTRUM.WHITE_DWARF,
	SPECTRUM.L,
	SPECTRUM.L,
	SPECTRUM.L,
	SPECTRUM.L,
	SPECTRUM.L,
)
const LIGHTEST_REMNANT = Float64Array.of(0.11, 1.1, 2.2)
const MASS_RETRIES = 4

function _typed(type: StarType): CompanionType {
	return { ...type, fixedMass: 0, massShare: 1 }
}

function _lookup({ rng, table, modifier }: MethodParams): number {
	return table[Math.max(0, Math.min(table.length - 1, DICE.two(rng) + modifier - 2))]!
}

function _other({ rng, modifier }: { rng: Rng; modifier: number }): StarType {
	const spectral = _lookup({ rng, table: OTHER_TYPES, modifier })
	return spectral === SPECTRUM.L ? SPECTRUM.rollBrownDwarf(rng) : REMNANT.type({ rng, spectral })
}

function _lesser({ rng, parent }: ParentParams): StarType {
	if (parent.spectral === SPECTRUM.WHITE_DWARF) return SPECTRUM.rollBrownDwarf(rng)
	if (SPECTRUM.isRemnant(parent.spectral)) return REMNANT.type({ rng, spectral: parent.spectral - 1 })
	const subtype = rng.randint({ min: 0, max: 9 })
	if (parent.spectral === SPECTRUM.M && subtype > parent.subtype) return SPECTRUM.rollBrownDwarf(rng)
	return {
		spectral: Math.min(parent.spectral + 1, SPECTRUM.M),
		luminosityClass: parent.luminosityClass === SPECTRUM.IV ? SPECTRUM.V : parent.luminosityClass,
		subtype,
	}
}

function _sibling({ rng, parent }: ParentParams): CompanionType {
	const { spectral, luminosityClass } = parent
	const step = DICE.one(rng)
	if (SPECTRUM.isRemnant(spectral)) {
		return { ..._typed(parent), fixedMass: Math.max(parent.mass * (1 - step / 10), LIGHTEST_REMNANT[spectral - SPECTRUM.WHITE_DWARF]!) }
	}
	const subtype = parent.subtype + step
	if (subtype <= 9) return _typed({ spectral, luminosityClass, subtype })
	const coolest = SPECTRUM.isBrownDwarf(spectral) ? SPECTRUM.Y : SPECTRUM.M
	return _typed({ spectral: Math.min(spectral + 1, coolest), luminosityClass, subtype: subtype - 10 })
}

function _twin({ rng, parent }: ParentParams): CompanionType {
	const share = 1 - (DICE.one(rng) - 1) / 100
	if (SPECTRUM.isRemnant(parent.spectral)) return { ..._typed(parent), fixedMass: parent.mass * share }
	return { ..._typed(parent), massShare: share }
}

function _unrelated({ rng, parent }: ParentParams): StarType {
	const type = SPECTRUM.roll(rng)
	if (SPECTRUM.isRemnant(parent.spectral)) return type
	const hotter = type.spectral < parent.spectral || (type.spectral === parent.spectral && type.subtype < parent.subtype)
	return hotter || SPECTRUM.mass(type) > parent.mass ? _lesser({ rng, parent }) : type
}

function _once({ rng, parent, close }: CompanionParams): CompanionType {
	if (SPECTRUM.isBrownDwarf(parent.spectral)) return _sibling({ rng, parent })
	const modifier = parent.luminosityClass === SPECTRUM.III || parent.luminosityClass === SPECTRUM.IV ? -1 : 0
	const table = SPECTRUM.isRemnant(parent.spectral) ? REMNANT_METHODS : close ? CLOSE_METHODS : WIDE_METHODS
	const method = _lookup({ rng, table, modifier })
	if (method === OTHER) return _typed(_other({ rng, modifier }))
	if (method === UNRELATED) return _typed(_unrelated({ rng, parent }))
	if (method === LESSER) return _typed(_lesser({ rng, parent }))
	return method === SIBLING ? _sibling({ rng, parent }) : _twin({ rng, parent })
}

function roll(params: CompanionParams): CompanionType {
	const { rng, parent } = params
	let type = _once(params)
	if (SPECTRUM.isRemnant(parent.spectral)) return type
	for (let attempt = 0; attempt < MASS_RETRIES; attempt++) {
		if (!SPECTRUM.isMainSequence(type.spectral) || SPECTRUM.mass(type) * type.massShare <= parent.mass) return type
		type = _typed(_lesser({ rng, parent }))
	}
	return _typed(SPECTRUM.rollBrownDwarf(rng))
}

export const COMPANION = { roll }
