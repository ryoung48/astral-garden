import type { CodeParams } from "@/model/atmosphere/types"

const AIRS = ["vacuum", "trace", "breathable", "exotic", "corrosive", "insidious", "gas"] as const
const VACUUM = 0
const TRACE = 1
const BREATHABLE = 2
const EXOTIC = 3
const CORROSIVE = 4
const INSIDIOUS = 5
const GAS = 6

const THICKNESSES = ["none", "very thin", "thin", "standard", "dense", "very dense", "unusual", "helium", "hydrogen"] as const
const VERY_THIN = 1
const THIN = 2
const STANDARD = 3
const DENSE = 4
const VERY_DENSE = 5
const UNUSUAL = 6
const HELIUM = 7

const ODDITIES = ["none", "uneven", "layered", "high radiation", "steam", "storms", "tides", "seasonal"] as const
const STEAM = 4

const HAZARDS = ["low oxygen", "high oxygen", "gas mix", "radioactive", "biologic", "particulates", "sulphur compounds", "occasionally corrosive"] as const
const LOW_OXYGEN = 1
const HIGH_OXYGEN = 2
const GAS_MIX = 4
const SULPHUR = 64

const CODES = { CLEAN: 6, EXOTIC: 10, CORROSIVE: 11, INSIDIOUS: 12, ENVELOPE: 13, GIANT: 14, UNUSUAL: 15, HELIUM: 16, HYDROGEN: 17 }
const AIR_CODES = Uint8Array.of(VACUUM, TRACE, BREATHABLE, CODES.EXOTIC, CODES.CORROSIVE, CODES.INSIDIOUS)
const FIRST_AIR_CODE = 2
const AIR_THICKNESS = Uint8Array.of(VERY_THIN, VERY_THIN, THIN, THIN, STANDARD, STANDARD, DENSE, DENSE)
const AIR_TAINTED = Uint8Array.of(1, 0, 1, 0, 0, 1, 0, 1)

function codeOf({ air, thickness, tainted }: CodeParams): number {
	if (air === GAS) return thickness === HELIUM ? CODES.HELIUM : CODES.HYDROGEN
	if (thickness === UNUSUAL) return CODES.UNUSUAL
	if (air !== BREATHABLE) return AIR_CODES[air]!
	if (thickness === VERY_DENSE) return CODES.ENVELOPE
	return FIRST_AIR_CODE + AIR_THICKNESS.findIndex((other, row) => other === thickness && AIR_TAINTED[row] === Number(tainted))
}

function hazardNames(hazards: number): string[] {
	return HAZARDS.filter((_, index) => hazards & (1 << index))
}

export const ATMOSPHERE = {
	AIRS,
	VACUUM,
	TRACE,
	BREATHABLE,
	EXOTIC,
	CORROSIVE,
	INSIDIOUS,
	GAS,
	THICKNESSES,
	VERY_DENSE,
	UNUSUAL,
	HELIUM,
	ODDITIES,
	STEAM,
	HAZARDS,
	LOW_OXYGEN,
	HIGH_OXYGEN,
	GAS_MIX,
	SULPHUR,
	codeOf,
	hazardNames,
}
