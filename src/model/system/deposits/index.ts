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
	asteroid: "rocky asteroids",
}
const SITES_BY_TYPE = PLANET.TYPES.map((type) => SITE_BY_TYPE[type])
const LEAST_SETTLED_RANK = HABITABILITY.LABELS.indexOf("habitable in places")
const MOST_ASTEROIDS = 6
const ONCE = 1
const SETTLED_ROLLS = 7
const ROLLS_PER_SIZE = 0.8
const DRY_BELOW = 0.3
const FLOORS: Partial<Record<Resource, number>> = { energy: 3, minerals: 1, food: 3 }
const FLOOR = Uint8Array.from(RESOURCES, (id) => FLOORS[id] ?? 0)
const COMMON = FLOOR.findLastIndex((least) => least > 0)
const MOST = 15

function _isSettled(ref: EntityRef): boolean {
	if (ENTITIES.isStar(ref) || ENTITIES.isBelt(ref)) return false
	const { worlds, row } = ENTITIES.rowOf(ref)
	if (worlds.air[row] !== ATMOSPHERE.BREATHABLE) return false
	return HABITABILITY.rank(HABITABILITY.score(SURVEY.setting(ref))) >= LEAST_SETTLED_RANK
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

function site(ref: EntityRef): Site {
	if (ENTITIES.isStar(ref)) return _starSite(ref)
	if (ENTITIES.isBelt(ref)) return BELTS.isIcy({ belts: ref.system.belts, belt: ENTITIES.beltOf(ref) }) ? "icy asteroids" : "rocky asteroids"
	const place = ENTITIES.rowOf(ref)
	const { worlds, row } = place
	if (_isSettled(ref)) return _isCold(place) ? "cold world" : worlds.water[row]! < DRY_BELOW ? "dry world" : "wet world"
	const fixed = SITES_BY_TYPE[worlds.type[row]!]
	if (fixed) return fixed
	if (_isCold(place)) return "frozen"
	return worlds.air[row]! >= ATMOSPHERE.EXOTIC ? "toxic" : "barren"
}

function _bulk(ref: EntityRef): PlanetBulk {
	const { stars, belts } = ref.system
	if (ENTITIES.isStar(ref)) return { mass: stars.mass[ref.entity]!, diameter: stars.age[ref.entity]! }
	if (ENTITIES.isBelt(ref)) {
		const belt = ENTITIES.beltOf(ref)
		return { mass: belts.inner[belt]!, diameter: belts.outer[belt]! }
	}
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
}

function fill({ amounts, ...ref }: FillParams): void {
	amounts.fill(0)
	const place = site(ref)
	const table = SITES[place]
	const rng = RANDOM.create(RANDOM.seedToNumber(`deposits:${PLANET.seedOf(_bulk(ref))}`))
	if (place === "dry world" || place === "cold world" || place === "wet world") {
		const { worlds, row } = ENTITIES.rowOf(ref)
		const rolls = Math.round(SETTLED_ROLLS + ROLLS_PER_SIZE * worlds.size[row]!)
		_settle({ rng, table, rolls, homeworld: worlds.ecology[row] === BIOSPHERE.HOMEWORLD, amounts })
		return
	}
	const rolls = !ENTITIES.isStar(ref) && ENTITIES.isBelt(ref) ? rng.randint({ min: 1, max: MOST_ASTEROIDS }) : ONCE
	_draw({ table, rolls, rng, sure: ENTITIES.isStar(ref) && ref.entity === STAR.PRIMARY, amounts })
}

function of(ref: EntityRef): Uint8Array {
	const amounts = new Uint8Array(RESOURCES.length)
	fill({ ...ref, amounts })
	return amounts
}

export const DEPOSITS = { RESOURCES, site, fill, of }
