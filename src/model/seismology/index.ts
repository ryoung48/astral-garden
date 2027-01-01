import { MAKEUP } from "@/model/climate/makeup"
import { PLANET } from "@/model/planet"
import type { Crust, CrustParams, SettingParams } from "@/model/seismology/types"

const REGIMES = ["dead", "low", "active", "extreme"] as const
const DEAD = 0
const LOW = 1
const EXTREME = 3
const ACTIVE_ABOVE = 10
const REGIME_ABOVE = Uint8Array.of(1, ACTIVE_ABOVE, 100)

const CRUSTS: Crust[] = [
	{ name: "mature plates", note: "Stiff plates drift and sink, as on today's Earth, leaving long mountain chains, deep trenches and wide oceans." },
	{ name: "early plates", note: "The first lasting plates, on a world hotter inside than Earth. Mountains are broad but low." },
	{ name: "episodic plates", note: "Plates start, stall and start again, so mountains and trenches come in broken stretches." },
	{ name: "sluggish plates", note: "Slow plates are carried by the hot rock beneath, squeezing land into very broad highlands." },
	{ name: "ridges only", note: "Plates spread apart at ridges in the sea but never sink, so land piles up into plateaus." },
	{ name: "distributed", note: "Many small plates bend all the way through, leaving knots of mountains and long island arcs." },
	{ name: "squishy lid", note: "Melt from below keeps the crust soft, so it stretches and folds instead of forming lasting plates." },
	{ name: "deformable lid", note: "The crust is too weak for plates or tall mountains. Folds are low and volcanoes are almost everywhere." },
	{ name: "drips and plumes", note: "One unbroken shell. Hot plumes lift volcanic highlands while cold patches sink into basins." },
	{ name: "heat pipes", note: "A very hot interior cools through volcanoes, and lava keeps burying the surface." },
	{ name: "stagnant lid", note: "Little heat is left. The crust is one thick, still shell that keeps its old craters and volcanoes." },
	{ name: "young crust", note: "The crust has only just hardened, and nothing has reshaped it yet." },
]
const MATURE = 0
const EARLY = 1
const EPISODIC = 2
const SLUGGISH = 3
const RIDGES = 4
const DISTRIBUTED = 5
const SQUISHY = 6
const DEFORMABLE = 7
const PLUMES = 8
const PIPES = 9
const STAGNANT = 10
const YOUNG = 11
const NONE = -1

const odds = (...rows: [number, number][]): Float64Array => {
	const weights = new Float64Array(CRUSTS.length)
	for (const [crust, weight] of rows) weights[crust] = weight
	return weights
}
const COOLED = odds([STAGNANT, 1])
const WARM_ICE = odds([SQUISHY, 1])
const FORMING = odds([YOUNG, 1])
const OVERHEATED = odds([PIPES, 1])
const SMALL_ACTIVE = odds([PLUMES, 4], [PIPES, 3], [SQUISHY, 3])
const FADING_WET = odds([SLUGGISH, 3], [RIDGES, 3], [STAGNANT, 3], [EPISODIC, 1])
const FADING_DRY = odds([STAGNANT, 5], [PLUMES, 3], [SQUISHY, 1], [EPISODIC, 1])
const HOT_INTERIOR = odds([PIPES, 4], [SQUISHY, 3], [DEFORMABLE, 2], [PLUMES, 1])
const WEAK_CRUST = odds([DEFORMABLE, 5], [SQUISHY, 3], [DISTRIBUTED, 2])
const WET_EARLY = odds([EARLY, 4], [EPISODIC, 3], [SLUGGISH, 2], [SQUISHY, 1])
const WET_MATURE = odds([MATURE, 5], [SLUGGISH, 2], [EPISODIC, 1], [DISTRIBUTED, 1], [PLUMES, 1])
const DRY = odds([PLUMES, 3], [SQUISHY, 3], [EPISODIC, 2], [DEFORMABLE, 1], [DISTRIBUTED, 1])

const FORMING_UNTIL = 0.5
const HOT_UNTIL = 1.5
const EARLY_UNTIL = 3.7
const MELTING = 273.15
const BOILING = 373.15
const WEAK_KELVIN = 600
const WEAK_GRAVITY = 1.5
const SNOWBALL = PLANET.type("snowball")
const GEO_TIDAL = PLANET.type("geo-tidal")
const PROTO = Uint8Array.of(PLANET.type("proto-dwarf"), PLANET.type("proto-terrestrial"))

function regime(stress: number): number {
	return REGIME_ABOVE.reduce((found, above) => found + Number(stress > above), DEAD)
}

function _setting({ kind, type, chemistry, water, kelvin, gravity, age, stress }: SettingParams): Float64Array {
	const activity = regime(stress)
	if (activity === DEAD) return COOLED
	if (type === SNOWBALL || (type === GEO_TIDAL && chemistry === MAKEUP.METHANE)) return activity === LOW ? COOLED : WARM_ICE
	if (age < FORMING_UNTIL || PROTO.includes(type)) return FORMING
	if (activity === EXTREME) return OVERHEATED
	if (kind === PLANET.DWARF) return activity === LOW ? COOLED : SMALL_ACTIVE
	const wet = water > 0 && kelvin > MELTING && kelvin < BOILING
	if (activity === LOW) return wet ? FADING_WET : FADING_DRY
	if (age < HOT_UNTIL) return HOT_INTERIOR
	if (kelvin >= WEAK_KELVIN || gravity >= WEAK_GRAVITY) return WEAK_CRUST
	if (!wet) return DRY
	return age < EARLY_UNTIL ? WET_EARLY : WET_MATURE
}

function crust({ rng, ...world }: CrustParams): number {
	return world.kind === PLANET.DWARF || world.kind === PLANET.TERRESTRIAL ? rng.weighted(_setting(world)) : NONE
}

export const SEISMOLOGY = { REGIMES, ACTIVE_ABOVE, CRUSTS, NONE, regime, crust }
