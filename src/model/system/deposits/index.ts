import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import { HABITABILITY } from "@/model/habitability"
import { PLANET } from "@/model/planet"
import type { PlanetBulk, PlanetType } from "@/model/planet/types"
import { STAR } from "@/model/star"
import { SPECTRUM } from "@/model/star/spectrum"
import { BELTS } from "@/model/system/belts"
import { DEPOSIT_CATALOG } from "@/model/system/deposits/catalog"
import type { Resource } from "@/model/system/deposits/catalog/types"
import { SITES } from "@/model/system/deposits/sites"
import type { Site } from "@/model/system/deposits/sites/types"
import type { DrawParams, FillParams, SettleParams } from "@/model/system/deposits/types"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import { SURVEY } from "@/model/system/survey"
import { RANDOM } from "@/shared/random"
import type { Rng } from "@/shared/random/types"

const { RESOURCES } = DEPOSIT_CATALOG
const SITE_BY_TYPE: Partial<Record<PlanetType, Site>> = {
	rockball: "barren",
	stygian: "barren",
	acheronian: "barren",
	asphodelian: "barren",
	chthonian: "barren",
	snowball: "frozen",
	meltball: "molten",
	hebean: "molten",
	"jani-lithic": "molten",
	"proto-dwarf": "molten",
	"proto-terrestrial": "molten",
	telluric: "toxic",
	jovian: "gas giant",
	helian: "gas giant",
	"proto-helian": "gas giant",
}
const SITES_BY_TYPE = PLANET.TYPES.map((type) => SITE_BY_TYPE[type])
const LEAST_SETTLED_RANK = HABITABILITY.LABELS.indexOf("habitable in places")
const MARGINAL_RANK = HABITABILITY.LABELS.indexOf("marginal")
const ONCE = 1
const SETTLED_ROLLS = 7
const ROLLS_PER_SIZE = 0.8
const DRY_BELOW = 0.3
const FLOORS: Partial<Record<Resource, number>> = { energy: 3, minerals: 1, food: 3 }
const FLOOR = Uint8Array.from(RESOURCES, (id) => FLOORS[id] ?? 0)
const COMMON = FLOOR.findLastIndex((least) => least > 0)
const MOST = 15
const COMMON_PER_SLOT = 8
const RARE_PER_SLOT = 3

function _breathableRank(ref: EntityRef): number {
	if (ENTITIES.isStar(ref) || ENTITIES.isBelt(ref)) return 0
	const { worlds, row } = ENTITIES.rowOf(ref)
	if (worlds.air[row] !== ATMOSPHERE.BREATHABLE) return 0
	return HABITABILITY.rank(HABITABILITY.score(SURVEY.setting(ref)))
}

function isHabitable(ref: EntityRef): boolean {
	return _breathableRank(ref) >= LEAST_SETTLED_RANK
}

function isMarginal(ref: EntityRef): boolean {
	return _breathableRank(ref) === MARGINAL_RANK
}

function _starSite({ system: { stars }, entity: star }: EntityRef): Site {
	const spectral = stars.spectral[star]!
	if (spectral === SPECTRUM.NEUTRON_STAR || spectral === SPECTRUM.BLACK_HOLE) return "collapsed star"
	if (STAR.isProtostar({ stars, star })) return "protostar"
	if (spectral === SPECTRUM.WHITE_DWARF || spectral < SPECTRUM.F) return "hot star"
	return spectral < SPECTRUM.K ? "yellow star" : "cool star"
}

function _isCold({ worlds, row }: ReturnType<typeof ENTITIES.rowOf>): boolean {
	return worlds.kelvin[row]! < CLIMATE.FREEZING[MAKEUP.WATER]!
}

function settledSite(ref: EntityRef): Site {
	const place = ENTITIES.rowOf(ref)
	return _isCold(place) ? "cold world" : place.worlds.water[place.row]! < DRY_BELOW ? "dry world" : "wet world"
}

function site(ref: EntityRef): Site {
	if (ENTITIES.isStar(ref)) return _starSite(ref)
	if (ENTITIES.isBelt(ref)) return BELTS.isIcy({ belts: ref.system.belts, belt: ENTITIES.beltOf(ref) }) ? "icy asteroids" : "rocky asteroids"
	if (ENTITIES.isAsteroid(ref)) return site({ ...ref, entity: ENTITIES.sharedHost(ref) })
	const place = ENTITIES.rowOf(ref)
	const { worlds, row } = place
	if (isHabitable(ref)) return settledSite(ref)
	const fixed = SITES_BY_TYPE[worlds.type[row]!]
	if (fixed) return fixed
	if (_isCold(place)) return "frozen"
	return worlds.air[row]! >= ATMOSPHERE.EXOTIC ? "toxic" : "barren"
}

function _bulk(ref: EntityRef): PlanetBulk {
	const { stars } = ref.system
	if (ENTITIES.isStar(ref)) return { mass: stars.mass[ref.entity]!, diameter: stars.age[ref.entity]! }
	const { worlds, row } = ENTITIES.rowOf(ref)
	return { mass: worlds.mass[row]!, diameter: worlds.diameter[row]! }
}

function _draw({ table, rolls, rng, sure, amounts }: DrawParams): void {
	const { nothing, total, resources, amounts: sizes, weights } = table
	for (let roll = 0; roll < rolls; roll++) {
		let left = rng.random() * (sure ? total : total + nothing)
		for (let vein = 0; vein < weights.length; vein++) {
			left -= weights[vein]!
			if (left > 0) continue
			amounts[resources[vein]!]! += sizes[vein]!
			break
		}
	}
}

function _settle({ homeworld, ...params }: SettleParams): void {
	const { amounts } = params
	_draw({ ...params, sure: false })
	for (let resource = 0; resource <= COMMON; resource++) amounts[resource] = Math.min(MOST, Math.max(FLOOR[resource]!, amounts[resource]!))
	if (homeworld) amounts.fill(0, COMMON + 1)
	for (let resource = 0; resource < amounts.length; resource++) amounts[resource]! *= resource <= COMMON ? COMMON_PER_SLOT : RARE_PER_SLOT
}

function _rng(ref: EntityRef): Rng {
	return RANDOM.create(RANDOM.seedToNumber(`deposits:${PLANET.seedOf(_bulk(ref))}`))
}

function fillSettled({ amounts, ...ref }: FillParams): void {
	amounts.fill(0)
	const { worlds, row } = ENTITIES.rowOf(ref)
	const rolls = Math.round(SETTLED_ROLLS + ROLLS_PER_SIZE * worlds.size[row]!)
	_settle({ rng: _rng(ref), table: SITES[settledSite(ref)], rolls, homeworld: worlds.ecology[row] === BIOSPHERE.HOMEWORLD, amounts })
}

function fill({ amounts, ...ref }: FillParams): void {
	amounts.fill(0)
	if (ENTITIES.isBelt(ref)) return
	const place = site(ref)
	if (place === "dry world" || place === "cold world" || place === "wet world") {
		fillSettled({ ...ref, amounts })
		return
	}
	_draw({ table: SITES[place], rolls: ONCE, rng: _rng(ref), sure: ENTITIES.isStar(ref) && ref.entity === STAR.PRIMARY, amounts })
}

function of(ref: EntityRef): Uint8Array {
	const amounts = new Uint8Array(RESOURCES.length)
	fill({ ...ref, amounts })
	return amounts
}

export const DEPOSITS = { RESOURCES, isHabitable, isMarginal, settledSite, site, fill, fillSettled, of }
