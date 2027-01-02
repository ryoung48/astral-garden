import { ATMOSPHERE } from "@/model/atmosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import { ORBIT } from "@/model/orbit"
import { PLANET } from "@/model/planet"
import type { PlanetType } from "@/model/planet/types"
import { SEISMOLOGY } from "@/model/seismology"
import { BELTS } from "@/model/system/belts"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import { SUBCLASSES } from "@/model/system/subclass/catalog"
import type { CycleNames, MakeupNames, Rule, SeaNames, Subclass, SubclassName, Subject } from "@/model/system/subclass/types"
import { SURVEY } from "@/model/system/survey"
import { TIDES } from "@/model/tides"

const STRETCHED = 0.1
const SWELTERING = 323.15
const SCORCHING = 373.15
const AMMONIA_CLOUDS = 120
const OXYGEN_BEGINS = 3
const OXYGEN_BUILT = 4
const HALF = 0.5
const MOSTLY = 0.8
const SCARCE = 0.15
const JUPITER = 317.8
const HEAVIEST_LIGHT = 0.2 * JUPITER
const HEAVIEST_MIDDLING = 0.8 * JUPITER
const HEAVIEST_JOVIAN = 2.5 * JUPITER

const isMetal = ({ material }: Subject) => material >= PLANET.METAL && material < PLANET.ENVELOPE
const isCarbon = ({ material }: Subject) => material === PLANET.CARBON
const isIce = ({ material }: Subject) => material <= PLANET.ICE
const isWet = ({ liquid }: Subject) => liquid > 0 && liquid <= MAKEUP.DEEP
const isSteamy = ({ thickness, surface }: Subject) => thickness === ATMOSPHERE.VERY_DENSE && surface > SWELTERING
const isBreathable = ({ air }: Subject) => air === ATMOSPHERE.BREATHABLE
const isClose = ({ zone }: Subject) => zone === ORBIT.EPISTELLAR
const isBeyondSnow = ({ kelvin }: Subject) => kelvin < BELTS.SNOW_KELVIN

const byMakeup =
	({ metal, rock, carbon, ice }: MakeupNames): Rule =>
	(subject) =>
		isMetal(subject) ? metal : isCarbon(subject) ? carbon : isIce(subject) ? ice : rock

function _bySea({ chemistry }: Subject, { water, ammonia, methane }: SeaNames): SubclassName {
	return chemistry === MAKEUP.METHANE ? methane : chemistry === MAKEUP.AMMONIA ? ammonia : water
}

function _cycle({ air, thaw, ...subject }: Subject, { quiet, between, active }: CycleNames): SubclassName {
	if (air <= ATMOSPHERE.TRACE) return quiet
	return subject.liquid > 0 && thaw >= 0 ? active : between
}

const MELTING = byMakeup({ metal: "Phaethonic", rock: "Apollonian", carbon: "Sethian", ice: "Apollonian" })
const QUIET = byMakeup({ metal: "Ferrinian", rock: "Lithic", carbon: "Carbonian", ice: "Gelidian" })

function _visiting({ eccentricity, hottest, surface }: Subject, threshold: number): boolean {
	return eccentricity >= STRETCHED && surface < threshold && hottest >= threshold
}

const _rockball: Rule = (subject) => {
	if (_visiting(subject, CLIMATE.BOILING_AWAY)) return MELTING(subject)
	if (isIce(subject) && _visiting(subject, BELTS.SNOW_KELVIN)) return "Erisian"
	const quiet = QUIET(subject)
	if (quiet === "Gelidian" && !isBeyondSnow(subject)) return "Cerean"
	if (quiet !== "Lithic") return quiet
	if (subject.lock === TIDES.STAR) return "Janian"
	if (isClose(subject) && subject.material === PLANET.ROCK_AND_METAL) return "Hermian"
	return subject.moon ? "Selenian" : "Lithic"
}

const _snowball: Rule = (subject) => {
	const { flexing, surge } = SURVEY.quakes(subject.ref)
	const kneading = SEISMOLOGY.regime(flexing + surge)
	if (kneading > SEISMOLOGY.DEAD) {
		if (isCarbon(subject)) return "Iapetean"
		if (kneading > SEISMOLOGY.LOW) return "Europan"
		return subject.air === ATMOSPHERE.VACUUM ? "Enceladusian" : "Tritonic"
	}
	if (_visiting(subject, BELTS.SNOW_KELVIN)) return "Erisian"
	return isCarbon(subject) ? "Carbonian" : "Gelidian"
}

const _geoTidal: Rule = (subject) =>
	isWet(subject) ? _bySea(subject, { water: isBreathable(subject) ? "Eupromethean" : "Promethean", ammonia: "Burian", methane: "Atlan" }) : null

const _geoCyclic: Rule = (subject) =>
	_bySea(subject, {
		water: _cycle(subject, { quiet: "Euarean", between: "Mesoarean", active: "Arean-Lacustric" }),
		ammonia: _cycle(subject, { quiet: "Euutgardian", between: "Mesoutgardian", active: "Utgard-Lacustric" }),
		methane: _cycle(subject, { quiet: "Eutitanian", between: "Mesotitanian", active: "Titan-Lacustric" }),
	})

const _gaian: Rule = (subject) => {
	const { frozen, water, age, stress, chemistry } = subject
	if (chemistry === MAKEUP.SULFUR) return "Thiogaian"
	if (chemistry === MAKEUP.CHLORINE) return "Chloritic Gaian"
	if (frozen) return "Gaian-Gelidian"
	if (isSteamy(subject)) return "Bathygaian"
	if (!isBreathable(subject)) return age < OXYGEN_BEGINS ? "Eogaian" : age < OXYGEN_BUILT ? "Mesogaian" : "Gaian"
	if (water > MOSTLY) return "Pelagic Gaian"
	if (water >= HALF) return "Continental"
	return SEISMOLOGY.regime(stress) === SEISMOLOGY.DEAD ? "Paludial" : "Campian"
}

const _tectonic: Rule = (subject) => {
	if (!isWet(subject)) return null
	return _bySea(subject, {
		water: _gaian(subject)!,
		ammonia: subject.thickness === ATMOSPHERE.VERY_DENSE ? "Bathyamunian" : "Amunian",
		methane: "Tartarian",
	})
}

const _oceanic: Rule = (subject) => {
	if (!isWet(subject)) return null
	const pelagic = subject.frozen ? "Pelagic-Gelidian" : subject.liquid === MAKEUP.DEEP ? "Bathypelagic" : isBreathable(subject) ? "Eupelagic" : "Pelagic"
	return _bySea(subject, { water: pelagic, ammonia: "Nunnic", methane: "Teathic" })
}

const _vesperian: Rule = (subject) => {
	if (!isWet(subject)) return null
	if (subject.chemistry === MAKEUP.CHLORINE) return "Chlorivesperian"
	if (subject.water < SCARCE || subject.thaw < 0) return "Janivesperian"
	return isSteamy(subject) ? "Bathyvesperian" : "Euvesperian"
}

const _helian: Rule = (subject) => {
	if (isWet(subject)) return isBeyondSnow(subject) ? "Cryonebulous" : "Geonebulous"
	if (isIce(subject)) return "Thean"
	if (isClose(subject)) return isCarbon(subject) ? "Thetusean" : "Halcyonic"
	if (isBeyondSnow(subject)) return null
	return isCarbon(subject) ? "Metusean" : "Hyperionic"
}

const _jovian: Rule = (subject) => {
	const { mass, kelvin } = subject
	const close = isClose(subject)
	if (mass < HEAVIEST_LIGHT) return close ? "Sokarian" : isBeyondSnow(subject) ? "Neptunian" : "Poseidonic"
	if (mass < HEAVIEST_MIDDLING) return close ? "Osirian" : !isBeyondSnow(subject) ? "Brammian" : kelvin > AMMONIA_CLOUDS ? "Khonsonian" : "Saturnian"
	if (mass < HEAVIEST_JOVIAN) return close ? "Junic" : "Jovic"
	return close ? "Superjunic" : "Superjovic"
}

const _rogue: Rule = ({ kind, surface, air }) => {
	if (kind === PLANET.JOVIAN) return "Odyssian"
	if (surface > SCORCHING) return "Kauketean"
	if (surface > CLIMATE.FREEZING[MAKEUP.WATER]!) return "Stevensonian"
	return air === ATMOSPHERE.GAS ? "Hauhetean" : "Nyxian"
}

const RULES: Partial<Record<PlanetType, Rule>> = {
	"proto-dwarf": byMakeup({ metal: "Protoferrinian", rock: "Protolithian", carbon: "Protocarbonic", ice: "Protogelidian" }),
	"proto-terrestrial": byMakeup({ metal: "Protolithic", rock: "Protolithic", carbon: "Protocarbonian", ice: "Protogelidic" }),
	asteroid: byMakeup({ metal: "Metallic", rock: "Silicaceous", carbon: "Carbonaceous", ice: "Gelidaceous" }),
	rockball: _rockball,
	snowball: _snowball,
	meltball: (subject) => (isCarbon(subject) ? "Lokian" : "Hephaestian"),
	hebean: (subject) => (isCarbon(subject) ? "Idunnian" : null),
	"geo-tidal": _geoTidal,
	"geo-cyclic": _geoCyclic,
	arid: (subject) => (isWet(subject) ? _bySea(subject, { water: "Darwinian", ammonia: "Saganian", methane: "Asimovian" }) : null),
	tectonic: _tectonic,
	oceanic: _oceanic,
	vesperian: _vesperian,
	telluric: (subject) => (isClose(subject) ? "Phosphorian" : "Cytherean"),
	helian: _helian,
	jovian: _jovian,
}

function of(ref: EntityRef): Subclass | null {
	if (ENTITIES.isStar(ref) || ENTITIES.isBelt(ref)) return null
	const world = ENTITIES.worldOf(ref)
	const { worlds, row } = ENTITIES.rowOf(ref)
	const sun = ENTITIES.sunOf(ref)
	const rule = ENTITIES.isRogue(ref) ? _rogue : RULES[PLANET.TYPES[world.type]!]
	const name = rule?.({
		...world,
		ref,
		moon: ENTITIES.isMoon(ref),
		liquid: worlds.liquid[row]!,
		thickness: worlds.thickness[row]!,
		zone: ORBIT.zone(sun),
		eccentricity: sun.eccentricity,
		stress: worlds.heat[row]! + worlds.surge[row]!,
	})
	return name ? { name, note: SUBCLASSES.NOTES[name] } : null
}

export const SUBCLASS = { of }
