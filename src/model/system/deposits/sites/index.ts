import { DEPOSIT_CATALOG } from "@/model/system/deposits/catalog"
import type { Resource } from "@/model/system/deposits/catalog/types"
import type { ScaleParams, Table, TableParams, Vein, Veins } from "@/model/system/deposits/sites/types"

const { RESOURCES } = DEPOSIT_CATALOG
const NOTHING = 100
const TRADE = 8.6
const scaled = ({ veins, by }: ScaleParams): Vein[] => veins.map(([amount, weight], at) => [amount, weight * (typeof by === "number" ? by : by[at]!)])
const table = ({ nothing = NOTHING, veins }: TableParams): Table => {
	const rows = Object.entries(veins).flatMap(([id, found]) =>
		found.map(([amount, weight]) => ({ resource: RESOURCES.indexOf(id as Resource), amount, weight })),
	)
	return {
		nothing,
		total: rows.reduce((sum, { weight }) => sum + weight, 0),
		resources: Uint8Array.from(rows, ({ resource }) => resource),
		amounts: Uint8Array.from(rows, ({ amount }) => amount),
		weights: Float64Array.from(rows, ({ weight }) => weight),
	}
}

const COMMON: Vein[] = [
	[2, 5],
	[3, 2.5],
	[4, 1],
	[5, 0.1],
]
const SCARCE: Vein[] = [
	[1, 1.5],
	[2, 0.5],
]
const ALLOYS: Vein[] = [
	[1, 2],
	[2, 0.5],
]
const CRYSTALS: Vein[] = [
	[1, 1],
	[2, 0.25],
]
const ZRO: Vein[] = [
	[1, 2.5],
	[2, 0.5],
]
const SOCIETY: Vein[] = [
	[2, 5],
	[3, 2.5],
	[4, 0.5],
	[5, 0.1],
]
const ENGINEERING: Vein[] = [
	[2, 2],
	[3, 1],
	[4, 0.2],
	[5, 0.05],
]
const PHYSICS: Vein[] = [
	[2, 1],
	[3, 0.5],
	[4, 0.05],
	[5, 0.01],
]
const withoutSmallest = (veins: Vein[]) => veins.slice(1)
const shining = ({ energy, physics }: { energy: number[]; physics: number }): Veins => ({
	energy: scaled({ veins: COMMON, by: energy }),
	"physics research": scaled({ veins: PHYSICS, by: physics }),
})
const collapsed = (by: number): Veins => ({
	"physics research": scaled({ veins: withoutSmallest(PHYSICS), by }),
	"engineering research": scaled({ veins: withoutSmallest(ENGINEERING), by }),
})

const LAND: Vein[] = [
	[1, 16],
	[2, 8],
	[3, 4],
]
const FINDS: Vein[] = [[1, 4]]
const FAVORED = 1.5
const settled = ({ dry = 1, cold = 1, wet = 1 }): Veins => ({
	energy: scaled({ veins: LAND, by: dry }),
	minerals: scaled({ veins: LAND, by: cold }),
	food: scaled({ veins: LAND, by: wet }),
	"volatile motes": scaled({ veins: FINDS, by: dry }),
	"rare crystals": scaled({ veins: FINDS, by: cold }),
	"exotic gas": scaled({ veins: FINDS, by: wet }),
})

export const SITES = {
	barren: table({ veins: { minerals: COMMON } }),
	frozen: table({ veins: { minerals: scaled({ veins: COMMON, by: 0.5 }), "rare crystals": CRYSTALS, "engineering research": ENGINEERING } }),
	molten: table({
		veins: { minerals: scaled({ veins: COMMON, by: 0.5 }), energy: COMMON, alloys: ALLOYS, "volatile motes": SCARCE },
		nothing: NOTHING + TRADE / 2,
	}),
	toxic: table({
		veins: { minerals: scaled({ veins: COMMON, by: 0.5 }), "exotic gas": SCARCE, zro: ZRO, "society research": SOCIETY },
		nothing: NOTHING + TRADE,
	}),
	"gas giant": table({
		veins: { energy: scaled({ veins: COMMON, by: 2 }), "exotic gas": SCARCE, "society research": SOCIETY, "engineering research": ENGINEERING },
		nothing: NOTHING + TRADE,
	}),
	"rocky asteroids": table({
		veins: { minerals: scaled({ veins: COMMON, by: [2, 3, 4, 5] }), alloys: ALLOYS, "volatile motes": SCARCE },
		nothing: NOTHING + 2 * TRADE,
	}),
	"icy asteroids": table({ veins: { energy: COMMON, "exotic gas": SCARCE, "rare crystals": CRYSTALS }, nothing: NOTHING + 2 * TRADE }),
	"cool star": table({ veins: shining({ energy: [1.5, 2, 2.5, 3], physics: 1.5 }) }),
	"yellow star": table({ veins: shining({ energy: [1.25, 1.5, 1.5, 1.25], physics: 2 }) }),
	"hot star": table({ veins: shining({ energy: [0.5, 0.5, 0.5, 0.5], physics: 3 }) }),
	protostar: table({ veins: collapsed(1) }),
	"collapsed star": table({ veins: collapsed(5) }),
	"dry world": table({ veins: settled({ dry: FAVORED }) }),
	"cold world": table({ veins: settled({ cold: FAVORED }) }),
	"wet world": table({ veins: settled({ wet: FAVORED }) }),
}
