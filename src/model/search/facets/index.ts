import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import { HABITABILITY } from "@/model/habitability"
import { MOON } from "@/model/moon"
import { ORBIT } from "@/model/orbit"
import { PASTA } from "@/model/pasta"
import type { Word } from "@/model/pasta/types"
import { PLANET } from "@/model/planet"
import type { PlanetType } from "@/model/planet/types"
import { RINGS } from "@/model/rings"
import type { Bits, Choice, Facet, FindParams, Option, PickParams, Placement, RowParams, WriteParams } from "@/model/search/facets/types"
import { SEISMOLOGY } from "@/model/seismology"
import { STAR } from "@/model/star"
import { SPECTRUM } from "@/model/star/spectrum"
import { BELTS } from "@/model/system/belts"
import { DEPOSITS } from "@/model/system/deposits"
import type { Resource } from "@/model/system/deposits/catalog/types"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import { REGIONS } from "@/model/system/regions"
import { SUBCLASS } from "@/model/system/subclass"
import { SUBCLASSES } from "@/model/system/subclass/catalog"
import type { SubclassName } from "@/model/system/subclass/types"
import { TIDES } from "@/model/tides"
import { TEXT } from "@/shared/text"

const WORD_BITS = 32
const NOTHING = 0
const NOTHING_HELD = -1

const flags = (...held: boolean[]): number => held.reduce((bits, flag, place) => (flag ? bits | (1 << place) : bits), NOTHING)
const named = (labels: readonly string[]): Choice[] => labels.map((label) => ({ label: TEXT.capitalize(label) }))
const last = (from: Float64Array, value: number): number => from.findLastIndex((least) => value >= least)

const STAR_COLORS = ["blue", "blue-white", "white", "yellow-white", "yellow", "orange", "red"]
const MOST_STARS = 4
const TYPE_TEXT: Record<Exclude<PlanetType, "asteroid belt">, [note: string, words?: string]> = {
	rockball: ["Small, airless and cratered.", "rocky"],
	snowball: ["Small and icy.", "ice"],
	meltball: ["Small and molten.", "lava"],
	hebean: ["Small, with volcanoes kept alive by tides.", "volcanic rocky"],
	"geo-tidal": ["Small, warmed by tides enough for air and seas.", "rocky"],
	stygian: ["Small, scorched by a dying star.", "burnt rocky"],
	arid: ["Dry, with small seas.", "desert rocky"],
	oceanic: ["Covered in sea.", "water"],
	tectonic: ["Seas and continents, like Earth.", "earth-like rocky"],
	telluric: ["Hot, under crushing air, like Venus.", "venus rocky"],
	acheronian: ["Rocky, scorched by a dying star.", "burnt"],
	helian: ["A rocky heart under deep, light gas.", "gas neptune"],
	panthalassic: ["Huge, with sea all over.", "water ocean"],
	asphodelian: ["A helian stripped bare by a dying star.", "burnt"],
	jovian: ["A gas giant, like Jupiter.", "jupiter"],
	chthonian: ["The bare heart of a gas giant.", "burnt"],
	asteroid: ["A large rock inside a belt.", "rocky"],
	"geo-cyclic": ["Small, switching between quiet and active ages.", "rocky"],
	vesperian: ["Star-locked, with seas and a band of twilight.", "tidally locked eyeball"],
	"jani-lithic": ["Star-locked and dry, close to its star.", "tidally locked rocky"],
	"proto-dwarf": ["Small and still forming.", "young"],
	"proto-terrestrial": ["Rocky and still forming.", "young"],
	"proto-helian": ["Large and still forming.", "young"],
}
const TYPE_CHOICES = Object.entries(TYPE_TEXT).map(([type, [note, words]]): Choice => ({ label: TEXT.capitalize(type), note, words }))
const SUBCLASS_NAMES = Object.keys(SUBCLASSES.NOTES) as SubclassName[]
const NO_SUBCLASS = 0
const SUBCLASS_PLACES = new Map(SUBCLASS_NAMES.map((name, at) => [name, at + 1]))
const SUBCLASS_CHOICES: Choice[] = [
	{ label: "No subclass", note: "A planet or moon that fits none of the subclasses.", words: "none plain" },
	...SUBCLASS_NAMES.map((name) => ({ label: name, note: SUBCLASSES.NOTES[name] })),
]
const MATERIAL_TEXT: Record<(typeof PLANET.MATERIALS)[number], [note?: string, words?: string]> = {
	"exotic ice": [undefined, "frozen"],
	"mostly ice": [undefined, "icy"],
	"mostly rock": [undefined, "rocky stone silicate"],
	"rock and metal": [undefined, "rocky iron"],
	"mostly metal": [undefined, "iron"],
	"compressed metal": [undefined, "iron dense"],
	"hydrogen and helium": ["Mostly light gas, as in a gas giant.", "gas"],
	carbon: ["Rich in carbon.", "diamond graphite"],
}
const LOCKS = [TIDES.STAR, TIDES.PLANET, TIDES.MOON, TIDES.RESONANT]
const SPIN_CHOICES: Choice[] = [
	{ label: "Star-locked", note: "One side always faces the star.", words: "tidally locked eyeball" },
	{ label: "Planet-locked", note: "A moon that always shows its planet the same side.", words: "tidally locked" },
	{ label: "Moon-locked", note: "A planet that always shows its moon the same side.", words: "tidally locked" },
	{ label: "3:2 resonance", note: "Turns three times for every two orbits.", words: "tidally locked mercury" },
	{ label: "Ultra fast spin", note: "One full turn takes under 10 hours.", words: "short day" },
	{ label: "Fast spin", note: "One full turn takes 10 to 18 hours.", words: "short day" },
	{ label: "Earth-like spin", note: "One full turn takes 18 to 30 hours.", words: "terrestrial day" },
	{ label: "Slow spin", note: "One full turn takes 30 to 72 hours.", words: "long day" },
	{ label: "Very slow spin", note: "One full turn takes 72 to 240 hours.", words: "long day" },
	{ label: "Longest days", note: "One full turn takes over 240 hours.", words: "slow spin long day" },
]
const ECCENTRICITY_CHOICES: Choice[] = [
	{ label: "Circular orbit", note: "Eccentricity under 0.01.", words: "round" },
	{ label: "Slightly eccentric", note: "Eccentricity 0.01 to 0.05." },
	{ label: "Moderately eccentric", note: "Eccentricity 0.05 to 0.15." },
	{ label: "Eccentric", note: "Eccentricity 0.15 to 0.3.", words: "stretched" },
	{ label: "Highly eccentric", note: "Eccentricity 0.3 to 0.6.", words: "stretched elliptical" },
	{ label: "Extremely eccentric", note: "Eccentricity of 0.6 or more.", words: "stretched elliptical" },
]
const SIMPLEST = Float64Array.of(0, 2, 4, 7, BIOSPHERE.SAPIENCE)
const SEA_FROM = Float64Array.of(Number.MIN_VALUE, 0.3, 0.7)
const OVERSIZED = 0.4
const TEMPERATURE_TEXT: Record<Word, [note: string, words?: string]> = {
	cryogenic: ["Never thaws, and averages below −100 °C.", "ice cold frozen"],
	frozen: ["Never thaws, even in the hottest season.", "ice cold"],
	cold: ["Thaws in summer, but averages below 5 °C.", "chilly"],
	temperate: ["Mild on average, with a cool season.", "mild earth-like"],
	tropical: ["Warm all year, and never above 40 °C.", "warm"],
	superseasonal: ["Cool winters and summers above 40 °C.", "extreme seasons"],
	hyperseasonal: ["Summers above 40 °C with freezing winters, or above 60 °C.", "extreme seasons"],
	hot: ["Warm all year, with summers of 40 to 60 °C."],
	torrid: ["Warm all year, with summers of 60 to 90 °C.", "hot"],
	boiling: ["Warm all year, with summers above 90 °C.", "hot"],
	scorching: ["Above 100 °C even in the coldest season.", "hot burning"],
}

const RESOURCE_TEXT: Partial<Record<Resource, string>> = {
	energy: "power credits",
	minerals: "ore metal mining",
	food: "farm crops",
	"exotic gas": "rare strategic",
	"rare crystals": "strategic",
	"volatile motes": "rare strategic explosive",
	zro: "rare strategic psionic",
	"society research": "science",
	"engineering research": "science",
}
const WORLD_RESOURCES = Object.keys(RESOURCE_TEXT) as Resource[]
const STAR_RESOURCES: Resource[] = ["energy", "physics research", "engineering research"]
const amounts = new Uint8Array(DEPOSITS.RESOURCES.length)

const offering =
	(resources: Resource[]): Bits =>
	({ system, entity }) => {
		DEPOSITS.fill({ system, entity, amounts })
		return flags(...resources.map((resource) => amounts[DEPOSITS.RESOURCES.indexOf(resource)]! > 0))
	}

function _isBelt(ref: EntityRef): boolean {
	return ENTITIES.isBelt(ref)
}

function _bodyBits(ref: EntityRef): number {
	if (ENTITIES.isMoon(ref)) return flags(false, true)
	if (!_isBelt(ref)) return ENTITIES.isAsteroid(ref) ? flags(false, false, true) : flags(true)
	return flags(false, false, false, true, BELTS.isIcy({ belts: ref.system.belts, belt: ENTITIES.beltOf(ref) }))
}

function _temperatureBits(ref: EntityRef): number {
	const { worlds, row } = ENTITIES.rowOf(ref)
	return 1 << PASTA.WORDS.indexOf(PASTA.word({ kelvin: worlds.kelvin[row]!, hottest: worlds.hottest[row]!, coldest: worlds.coldest[row]! }))
}

function _seaBits(ref: EntityRef): number {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const liquid = worlds.liquid[row]!
	if (liquid === MAKEUP.CORE) return NOTHING
	const ordinary = liquid !== MAKEUP.MOLTEN && liquid !== MAKEUP.DEEP
	const sea = last(SEA_FROM, worlds.water[row]!)
	return flags(ordinary && sea < 0, ordinary && sea === 0, ordinary && sea === 1, ordinary && sea === 2, liquid === MAKEUP.DEEP, liquid === MAKEUP.MOLTEN)
}

function _hasLiquidWater(ref: EntityRef): boolean {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const chemistry = worlds.chemistry[row]!
	const liquid = worlds.liquid[row]!
	return (
		worlds.water[row]! > 0 &&
		liquid < MAKEUP.MOLTEN &&
		chemistry !== MAKEUP.AMMONIA &&
		chemistry !== MAKEUP.METHANE &&
		worlds.air[row]! > ATMOSPHERE.TRACE &&
		worlds.kelvin[row]! >= CLIMATE.FREEZING[chemistry]!
	)
}

function _subclass(ref: EntityRef): number {
	if (_isBelt(ref)) return NOTHING_HELD
	const name = SUBCLASS.of(ref)?.name
	return name ? SUBCLASS_PLACES.get(name)! : NO_SUBCLASS
}

function _spinBits(ref: EntityRef): number {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const lock = worlds.lock[row]!
	if (lock !== TIDES.FREE) return 1 << LOCKS.indexOf(lock)
	return 1 << (LOCKS.length + TIDES.DAY_FROM.findLastIndex((least) => worlds.day[row]! >= least) + 1)
}

function _eccentricityBits(ref: EntityRef): number {
	if (ENTITIES.isRogue(ref)) return NOTHING
	const { worlds, row } = ENTITIES.rowOf(ref)
	return 1 << (ORBIT.ECCENTRICITY_FROM.findLastIndex((least) => worlds.eccentricity[row]! >= least) + 1)
}

function _isTwin(ref: EntityRef): boolean {
	const { bodies, moons } = ref.system
	const { row } = ENTITIES.rowOf(ref)
	const body = ENTITIES.isMoon(ref) ? moons.body[row]! : row
	if (bodies.lock[body] !== TIDES.MOON) return false
	const sizeOf = ({ mass, diameter }: typeof bodies | typeof moons, at: number) => ({ mass: mass[at]!, diameter: diameter[at]! })
	const parent = sizeOf(bodies, body)
	const isTwin = (moon: number) => moons.body[moon] === body && MOON.isTwin({ parent, moon: sizeOf(moons, moon) })
	return ENTITIES.isMoon(ref) ? isTwin(row) : Array.from({ length: moons.count }, (_, moon) => moon).some(isTwin)
}

function _featureBits(ref: EntityRef): number {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const planet = !ENTITIES.isMoon(ref)
	const colliding = ENTITIES.collisionOf(ref) !== null
	return flags(
		_hasLiquidWater(ref),
		worlds.ecology[row] === BIOSPHERE.HOMEWORLD,
		colliding || SEISMOLOGY.regime(worlds.heat[row]! + worlds.surge[row]!) === SEISMOLOGY.EXTREME,
		ENTITIES.isTrojan(ref),
		planet && ref.system.bodies.center[row] === REGIONS.BARYCENTER,
		!planet && worlds.diameter[row]! >= OVERSIZED * ref.system.bodies.diameter[ref.system.moons.body[row]!]!,
		_isTwin(ref),
		ENTITIES.isRogue(ref),
		colliding,
	)
}

function _starBits({ system: { stars }, entity: star }: EntityRef): number {
	const spectral = stars.spectral[star]!
	const luminosityClass = stars.luminosityClass[star]!
	const shared = STAR_COLORS.length
	if (spectral < shared) return 1 << spectral
	const neutron = spectral === SPECTRUM.NEUTRON_STAR
	const dead = flags(
		SPECTRUM.isBrownDwarf(spectral),
		spectral === SPECTRUM.WHITE_DWARF,
		neutron,
		luminosityClass === SPECTRUM.PULSAR,
		luminosityClass === SPECTRUM.MAGNETAR,
		spectral === SPECTRUM.BLACK_HOLE,
	)
	return dead << shared
}

function _stageBits({ system: { stars }, entity: star }: EntityRef): number {
	const spectral = stars.spectral[star]!
	if (SPECTRUM.isRemnant(spectral) || SPECTRUM.isBrownDwarf(spectral)) return NOTHING
	const luminosityClass = stars.luminosityClass[star]!
	const giant = SPECTRUM.isGiant(luminosityClass)
	const bright = luminosityClass < SPECTRUM.II
	return flags(
		STAR.isProtostar({ stars, star }),
		STAR.isPrimordial({ stars, star }),
		luminosityClass === SPECTRUM.V,
		luminosityClass === SPECTRUM.VI,
		luminosityClass === SPECTRUM.IV,
		giant && !bright,
		bright,
	)
}

const typeOf = (ref: EntityRef): number => {
	const { worlds, row } = ENTITIES.rowOf(ref)
	return worlds.type[row]!
}
const airOf = (ref: EntityRef): number => {
	const { worlds, row } = ENTITIES.rowOf(ref)
	return worlds.air[row]!
}
const solid =
	(bits: Bits): Bits =>
	(ref) =>
		_isBelt(ref) ? NOTHING : bits(ref)
const FACETS_LIST: Facet[] = [
	{
		title: "Life",
		about: "world",
		choices: [
			{ label: "Lifeless", note: "Nothing is alive here, though its building blocks may be.", words: "none sterile dead" },
			{ label: "Microbes", note: "Single cells, simple or complex.", words: "bacteria alive" },
			{ label: "Visible life", note: "Simple bodies up to large plants or animals.", words: "alive plants animals" },
			{ label: "Rich ecosystems", note: "Complex webs of life, up to species close to sapience.", words: "alive plants animals complex social" },
			{ label: "Sapient life", note: "A species here thinks as people do.", words: "alive intelligent people civilization aliens" },
		],
		bits: solid((ref) => {
			const { worlds, row } = ENTITIES.rowOf(ref)
			return 1 << last(SIMPLEST, worlds.life[row]!)
		}),
	},
	{
		title: "Habitability",
		about: "world",
		choices: named(HABITABILITY.LABELS).map((choice, place, { length }) =>
			place === length - 1 ? { ...choice, words: "earth-like earthlike paradise" } : choice,
		),
		bits: solid(({ score }) => 1 << HABITABILITY.rank(score)),
	},
	{
		title: "Resources",
		about: "world",
		choices: WORLD_RESOURCES.map((resource) => ({ label: TEXT.capitalize(resource), words: RESOURCE_TEXT[resource] })),
		bits: offering(WORLD_RESOURCES),
	},
	{
		title: "Temperature",
		about: "world",
		choices: PASTA.WORDS.map((word) => ({ label: TEXT.capitalize(word), note: TEMPERATURE_TEXT[word][0], words: TEMPERATURE_TEXT[word][1] })),
		bits: solid(_temperatureBits),
	},
	{
		title: "Air",
		about: "world",
		choices: named(ATMOSPHERE.AIRS),
		bits: solid((ref) => 1 << airOf(ref)),
	},
	{
		title: "Unusual air",
		about: "world",
		choices: [
			{ label: "Any unusual air", note: "Mostly on large worlds, such as helians.", words: "odd strange atmosphere" },
			{ label: "Uneven", note: "The air is much thicker in some regions than others.", words: "ellipsoid atmosphere" },
			{ label: "Layered", note: "Strong gravity makes pressure change quickly with height.", words: "atmosphere" },
			{ label: "High radiation", note: "Radiation in the air itself.", words: "radioactive atmosphere" },
			{ label: "Steam", note: "Thick, wet air over hot seas.", words: "atmosphere water vapor" },
			{ label: "Storms", note: "Violent weather that rarely stops.", words: "wind atmosphere" },
			{ label: "Tides", note: "The air swells and thins as tides pass.", words: "tidal atmosphere" },
			{ label: "Seasonal", note: "The air changes with the seasons.", words: "atmosphere" },
		],
		bits: solid((ref) => {
			const { worlds, row } = ENTITIES.rowOf(ref)
			const oddity = worlds.oddity[row]!
			return oddity ? 1 | (1 << oddity) : NOTHING
		}),
	},
	{
		title: "Seas",
		about: "world",
		choices: [
			{ label: "Dry", words: "desert no water" },
			{ label: "Small seas", note: "Under 30% covered, liquid or ice.", words: "water ocean lakes" },
			{ label: "Seas and land", note: "30% to 70% covered, liquid or ice.", words: "water ocean continents" },
			{ label: "Mostly sea", note: "Over 70% covered, liquid or ice.", words: "water ocean islands" },
			{ label: "Deep ocean", note: "Sea all over, with no land at all.", words: "water" },
			{ label: "Molten", words: "lava magma" },
		],
		bits: solid(_seaBits),
	},
	{
		title: "Features",
		about: "world",
		every: true,
		choices: [
			{ label: "Liquid water", note: "Open water that is not frozen on average.", words: "sea ocean" },
			{ label: "Homeworld", note: "Where a nation began.", words: "capital home" },
			{ label: "Extreme quakes", note: "The highest level of seismic activity.", words: "volcanic seismic volcanoes" },
			{ label: "Trojan", note: "Shares a larger planet's orbit.", words: "co-orbital" },
			{ label: "Circles two stars", words: "circumbinary binary tatooine" },
			{ label: "Oversized moon", note: "A moon at least 40% as wide as its planet. Ours is 27%.", words: "large big" },
			{ label: "Twin planets", note: "Two worlds of similar size circling each other, always face to face.", words: "double binary same size moon" },
			{ label: "Rogue planet", note: "Drifts between the stars, with no sun of its own.", words: "starless adrift orphan wandering" },
			{ label: "Collided planets", note: "Two planets caught merging into one.", words: "collision colliding impact merging merged crash" },
		],
		bits: solid(_featureBits),
	},
	{
		title: "Rings",
		about: "world",
		choices: RINGS.TIERS.slice(RINGS.MINOR).map((tier) => ({
			label: tier === "vast disk" ? "Vast disk" : `${TEXT.capitalize(tier)} rings`,
			words: tier === "vast disk" ? "rings ringed young" : tier === "complex" ? "major saturn" : "ringed",
		})),
		bits: solid((ref) => {
			const rings = ENTITIES.ringsOf(ref)
			return rings ? 1 << (rings.tier - RINGS.MINOR) : NOTHING
		}),
	},
	{
		title: "Body",
		about: "world",
		choices: [{ label: "Planet" }, { label: "Moon" }, { label: "Asteroid" }, { label: "Asteroid belt" }, { label: "Ice belt", words: "asteroid icy" }],
		bits: _bodyBits,
	},
	{
		title: "World type",
		about: "world",
		choices: TYPE_CHOICES,
		bits: solid((ref) => 1 << (typeOf(ref) - 1)),
	},
	{
		title: "Composition",
		about: "world",
		choices: PLANET.MATERIALS.map((material) => ({ label: TEXT.capitalize(material), note: MATERIAL_TEXT[material][0], words: MATERIAL_TEXT[material][1] })),
		bits: solid((ref) => {
			const { worlds, row } = ENTITIES.rowOf(ref)
			return 1 << worlds.material[row]!
		}),
	},
	{
		title: "Rotation",
		about: "world",
		choices: SPIN_CHOICES,
		bits: solid(_spinBits),
	},
	{
		title: "Eccentricity",
		about: "world",
		choices: ECCENTRICITY_CHOICES,
		bits: solid(_eccentricityBits),
	},
	{
		title: "Star",
		about: "star",
		choices: [
			...STAR_COLORS.map((color, spectral) => ({ label: `${SPECTRUM.IDS[spectral]} ${color}`, words: color === "yellow" ? "sun-like sunlike" : "" })),
			{ label: "Brown dwarf" },
			{ label: "White dwarf", words: "dead remnant" },
			{ label: "Neutron star", words: "dead remnant" },
			{ label: "Pulsar", words: "neutron dead remnant" },
			{ label: "Magnetar", words: "neutron dead remnant" },
			{ label: "Black hole", words: "dead remnant" },
		],
		bits: _starBits,
	},
	{
		title: "Star resources",
		about: "star",
		choices: STAR_RESOURCES.map((resource) => ({ label: `Star ${resource}`, words: "resources power science" })),
		bits: offering(STAR_RESOURCES),
	},
	{
		title: "Star stage",
		about: "star",
		choices: [
			{ label: "Protostar", note: "Under 10 million years old.", words: "young baby" },
			{ label: "Young star", note: "Under 100 million years old.", words: "primordial" },
			{ label: "Main sequence", words: "dwarf" },
			{ label: "Subdwarf" },
			{ label: "Subgiant" },
			{ label: "Giant", words: "red" },
			{ label: "Supergiant", words: "red" },
		],
		bits: _stageBits,
	},
	{
		title: "Stars together",
		about: "star",
		choices: [
			{ label: "Single" },
			{ label: "Two", words: "binary double" },
			{ label: "Three", words: "trinary triple" },
			{ label: "Four or more", words: "quadruple" },
		],
		bits: ({ system: { stars } }) => 1 << (Math.min(MOST_STARS, stars.count) - 1),
	},
	{
		title: "Subclass",
		about: "world",
		choices: SUBCLASS_CHOICES,
		choice: _subclass,
	},
]

const placements: Placement[] = []
let used = 0
for (const { about, every, choices } of FACETS_LIST) {
	if ((used % WORD_BITS) + choices.length > WORD_BITS) used = Math.ceil(used / WORD_BITS) * WORD_BITS
	const shift = used % WORD_BITS
	const masks = Array.from(
		{ length: Math.ceil(choices.length / WORD_BITS) },
		(_, at) => (2 ** Math.min(WORD_BITS, choices.length - at * WORD_BITS) - 1) << shift,
	)
	placements.push({ word: Math.floor(used / WORD_BITS), shift, masks, star: about === "star", every: every === true })
	used += choices.length
}
const WORDS = Math.ceil(used / WORD_BITS)
const OPTIONS: Option[] = FACETS_LIST.flatMap(({ about, choices }, facet) =>
	choices.map((choice, place) => ({ ...choice, id: placements[facet]!.word * WORD_BITS + placements[facet]!.shift + place, facet, about })),
)
const HAYSTACKS = OPTIONS.map(({ label, words = "", facet }) => `${label} ${words} ${FACETS_LIST[facet]!.title}`.toLowerCase())

function write(params: WriteParams): void {
	const { words, row } = params
	const star = ENTITIES.isStar(params)
	for (let at = 0; at < placements.length; at++) {
		const place = placements[at]!
		if (place.star !== star) continue
		const facet = FACETS_LIST[at]!
		const from = row * WORDS + place.word
		if ("bits" in facet) words[from]! |= facet.bits(params) << place.shift
		else {
			const choice = facet.choice(params)
			if (choice !== NOTHING_HELD) words[from + Math.floor(choice / WORD_BITS)]! |= 1 << (choice % WORD_BITS)
		}
	}
}

function asks({ picks, place: { word, masks } }: Pick<RowParams, "picks" | "place">): boolean {
	return masks.some((mask, at) => (picks[word + at]! & mask) !== 0)
}

function holds({ words, from, place: { word, masks } }: Omit<RowParams, "picks">): boolean {
	return masks.some((mask, at) => (words[from + word + at]! & mask) !== 0)
}

function passes({ words, from, picks, place: { word, masks, every } }: RowParams): boolean {
	let any = false
	let all = true
	for (let at = 0; at < masks.length; at++) {
		const asked = picks[word + at]! & masks[at]!
		const held = words[from + word + at]! & asked
		if (held !== 0) any = true
		if (held !== asked) all = false
	}
	return every ? all : any
}

function none(): Uint32Array {
	return new Uint32Array(WORDS)
}

function has({ picks, option }: PickParams): boolean {
	return (picks[option >> 5]! & (1 << (option & 31))) !== 0
}

function toggle({ picks, option }: PickParams): Uint32Array {
	const changed = picks.slice()
	changed[option >> 5]! ^= 1 << (option & 31)
	return changed
}

function picked(picks: Uint32Array): Option[] {
	return OPTIONS.filter(({ id }) => has({ picks, option: id }))
}

function find({ text }: FindParams): Option[] {
	const wanted = text.toLowerCase().split(/\s+/).filter(Boolean)
	return OPTIONS.filter((_, at) => wanted.every((word) => HAYSTACKS[at]!.includes(word)))
}

export const FACETS = {
	WORDS,
	WORD_BITS,
	PLACEMENTS: placements as readonly Placement[],
	HEADS: FACETS_LIST.map(({ title, every }) => ({ title, note: every ? "Must have all you pick" : undefined })),
	write,
	asks,
	holds,
	passes,
	none,
	has,
	toggle,
	picked,
	find,
}
