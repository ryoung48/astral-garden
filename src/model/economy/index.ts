import { CALENDAR } from "@/model/calendar"
import { PROSPECTS } from "@/model/economy/prospects"
import { RULES } from "@/model/economy/rules"
import { SPECIALTIES } from "@/model/economy/specialties"
import type { AdvanceParams, Economy, EconomyParams, FoundParams, LiveParams, NationParams, PlaceParams, RoomParams, WorkParams } from "@/model/economy/types"
import { WARES } from "@/model/economy/wares"
import { HABITABILITY } from "@/model/habitability"
import { WORLD } from "@/model/world"

const { COUNT, ENERGY, MINERALS, FOOD, RESEARCH, GOODS, ALLOYS } = WARES
const { KINDS } = PROSPECTS
const NONE = -1
const MONTHS = CALENDAR.MONTHS_PER_YEAR
const GARDEN = HABITABILITY.LABELS.indexOf("garden world")
const SUITABLE = HABITABILITY.LABELS.indexOf("suitable")
const PATCHY = HABITABILITY.LABELS.indexOf("habitable in places")
const pools = new Float64Array(COUNT)
const potential = new Float64Array(COUNT)

function _roomAt({ rules, score }: RoomParams): number {
	if (score > HABITABILITY.BASE) return rules.lushRoom
	const rank = HABITABILITY.rank(score)
	return rank >= GARDEN ? rules.gardenRoom : rank >= SUITABLE ? rules.suitableRoom : rules.patchyRoom
}

function _roomOn({ economy: { prospects, rules }, nation, prospect }: FoundParams): number {
	if (HABITABILITY.rank(prospects.score[prospect]!) < PATCHY) return rules.marginalRoom
	const strange = prospects.climate[prospect] !== prospects.homeClimate[nation]
	return _roomAt({ rules, score: prospects.score[prospect]! }) - (strange ? rules.strangeClimate : 0)
}

function _place({ economy, nation, system, size, room }: PlaceParams): number {
	const { rules, ceiling, next, home, distance, world } = economy
	const { positions, homes } = world.galaxy
	const colony = economy.colonies++
	const capital = homes[nation]!
	economy.specialty[colony] = SPECIALTIES.NONE
	economy.stability[colony] = rules.calm + rules.goodsCalm
	economy.room[colony] = size * rules.peoplePerSize
	economy.mostPeople[colony] = size * rules.peoplePerSize * room
	economy.hardship[colony] = 1 + Math.max(0, 1 - room) * rules.hardshipGoods
	const far = Math.hypot(positions[2 * system]! - positions[2 * capital]!, positions[2 * system + 1]! - positions[2 * capital + 1]!)
	distance[colony] = far
	const at = colony * COUNT
	for (let field = RESEARCH; field < GOODS; field++) ceiling[at + field] = (size * rules.researchPerSize) / (GOODS - RESEARCH)
	ceiling[at + GOODS] = size * rules.goodsPerSize
	ceiling[at + ALLOYS] = size * rules.alloysPerSize
	if (home[nation] === NONE) {
		home[nation] = colony
		next[colony] = NONE
		return colony
	}
	let before = home[nation]!
	while (next[before] !== NONE && distance[next[before]!]! <= far) before = next[before]!
	next[colony] = next[before]!
	next[before] = colony
	return colony
}

function _settleHome({ economy, nation }: NationParams): void {
	const { rules, ceiling, people, world, stock } = economy
	const size = rules.homeSize
	const colony = _place({ economy, nation, system: world.galaxy.homes[nation]!, size, room: _roomAt({ rules, score: economy.prospects.homeScore[nation]! }) })
	economy.specialty[colony] = SPECIALTIES.MIXED
	people[colony] = size * rules.peoplePerSize * rules.homeFullness
	ceiling[colony * COUNT + ENERGY] = rules.homeEnergy
	ceiling[colony * COUNT + MINERALS] = rules.homeMinerals
	ceiling[colony * COUNT + FOOD] = rules.homeFood
	const output = rules.homeFullness ** rules.crowding
	const months = rules.startYears * MONTHS
	const at = nation * COUNT
	stock[at + FOOD] = people[colony]! * rules.foodPerBillion * months
	stock[at + GOODS] = people[colony]! * rules.goodsPerBillion * months
	stock[at + ENERGY] = rules.homeEnergy * output * months
	stock[at + MINERALS] = rules.homeMinerals * output * months
	stock[at + ALLOYS] = rules.alloysPerStarbase * months
}

function _found({ economy, nation, prospect }: FoundParams): void {
	const { prospects, people, home, ceiling, rules } = economy
	const room = _roomOn({ economy, nation, prospect })
	const colony = _place({ economy, nation, system: prospects.system[prospect]!, size: prospects.size[prospect]!, room })
	people[colony] = rules.settlers
	people[home[nation]!]! -= rules.settlers
	for (let resource = 0; resource < RESEARCH; resource++) ceiling[colony * COUNT + resource] = prospects.deposits[prospect * KINDS + resource]!
}

function _annex(economy: Economy): void {
	const { world, prospects, stations, openHead, openNext } = economy
	for (; economy.seen < world.logged; economy.seen++) {
		const system = world.log[economy.seen]!
		const nation = world.owner[system]!
		for (let resource = 0; resource < KINDS; resource++) stations[nation * COUNT + resource]! += prospects.stations[system * KINDS + resource]!
		for (let prospect = prospects.worldOffset[system]!; prospect < prospects.worldOffset[system + 1]!; prospect++) {
			if (prospects.primitive[prospect] === 1) continue
			openNext[prospect] = openHead[nation]!
			openHead[nation] = prospect
		}
	}
}

function _draw(ware: number, wanted: number): number {
	const given = Math.min(wanted, pools[ware]!)
	pools[ware]! -= given
	return wanted > 0 ? given / wanted : 1
}

function _running({ economy: { made, capacity }, nation }: NationParams, ware: number): number {
	const able = capacity[nation * COUNT + ware]!
	return able > 0 ? made[nation * COUNT + ware]! / able : 1
}

function _keepStarbases({ economy: { rules, world, need }, nation }: NationParams): number {
	const wanted = world.held[nation]! * rules.alloysPerStarbase
	need[nation * COUNT + ALLOYS] = wanted
	return Math.max(rules.leastOutput, _draw(ALLOYS, wanted * MONTHS))
}

function _runStations({ economy, nation }: NationParams): void {
	const { rules, stations, made, need } = economy
	const at = nation * COUNT
	const upkept = _keepStarbases({ economy, nation })
	let worked = 0
	for (let ware = ENERGY + 1; ware < KINDS; ware++) worked += stations[at + ware]! * upkept
	const wanted = worked * rules.energyPerStationOutput
	need[at + ENERGY]! += wanted
	const powered = upkept * Math.max(rules.leastOutput, _draw(ENERGY, wanted * MONTHS))
	made[at + ENERGY]! += stations[at + ENERGY]! * upkept
	for (let ware = ENERGY + 1; ware < KINDS; ware++) made[at + ware]! += stations[at + ware]! * powered
}

function _work({ economy, colony, at, goodsRunning, alloysRunning }: WorkParams): void {
	const { rules, people, room, specialty, ceiling, output, made, need, capacity } = economy
	const scale = (people[colony]! / room[colony]!) ** rules.crowding
	const held = specialty[colony]!
	const extra = SPECIALTIES.bonus({ rules, specialty: held })
	let worked = 0
	for (let ware = 0; ware < COUNT; ware++) {
		const favored = SPECIALTIES.favors({ specialty: held, ware })
		potential[ware] = ceiling[colony * COUNT + ware]! * scale * (favored ? extra : 1)
		if (ware !== ENERGY) worked += potential[ware]! * (ware === GOODS ? goodsRunning : ware === ALLOYS ? alloysRunning : 1)
	}
	const wanted = worked * rules.energyPerOutput
	need[at + ENERGY]! += wanted
	const powered = Math.max(rules.leastOutput, _draw(ENERGY, wanted * MONTHS))
	output[colony] = scale * powered
	made[at + ENERGY]! += potential[ENERGY]!
	for (let ware = ENERGY + 1; ware < GOODS; ware++) made[at + ware]! += potential[ware]! * powered
	capacity[at + GOODS]! += potential[GOODS]! * powered
	capacity[at + ALLOYS]! += potential[ALLOYS]! * powered
}

function _live({ economy, colony, at }: LiveParams): void {
	const { rules, people, mostPeople, hardship, distance, stability, need } = economy
	const count = people[colony]!
	const food = count * rules.foodPerBillion
	const goods = count * rules.goodsPerBillion * hardship[colony]!
	need[at + FOOD]! += food
	need[at + GOODS]! += goods
	const fed = _draw(FOOD, food * MONTHS)
	const supplied = _draw(GOODS, goods * MONTHS)
	people[colony] = count * (1 + (fed < 1 ? -rules.starvation * (1 - fed) : rules.growth * (1 - count / mostPeople[colony]!)))
	const aim = Math.max(0, rules.calm + rules.goodsCalm * supplied - rules.hungerCalm * (1 - fed) - rules.distanceCalm * distance[colony]!)
	stability[colony]! += Math.max(-rules.calmStep, Math.min(rules.calmStep, aim - stability[colony]!))
}

function _manufacture({ economy, nation }: NationParams): void {
	const { rules, made, need, capacity } = economy
	const { mineralsPerGoods, mineralsPerAlloy, reserveYears } = rules
	const goods = nation * COUNT + GOODS
	const alloys = nation * COUNT + ALLOYS
	const missing = need[goods]! * (1 + reserveYears) - pools[GOODS]! / MONTHS
	const wanted = Math.max(0, Math.min(capacity[goods]!, missing))
	const minerals = pools[MINERALS]! / MONTHS
	made[goods] = Math.min(wanted, minerals / mineralsPerGoods)
	const left = minerals - made[goods]! * mineralsPerGoods
	const upkeep = Math.min(capacity[alloys]!, need[alloys]!, left / mineralsPerAlloy)
	const unreserved = left - need[goods]! * mineralsPerGoods * reserveYears
	made[alloys] = Math.max(upkeep, Math.min(capacity[alloys]!, unreserved / mineralsPerAlloy))
	need[nation * COUNT + MINERALS] = wanted * mineralsPerGoods + capacity[alloys]! * mineralsPerAlloy
	pools[MINERALS]! -= (made[goods]! * mineralsPerGoods + made[alloys]! * mineralsPerAlloy) * MONTHS
}

function _store({ economy, nation }: NationParams): void {
	const { rules, stock, made, need, met, spare } = economy
	for (let ware = 0; ware < COUNT; ware++) {
		const at = nation * COUNT + ware
		const wanted = need[at]! * MONTHS
		met[at] = wanted > 0 ? (stock[at]! - pools[ware]!) / wanted : 1
		const total = pools[ware]! + made[at]! * MONTHS
		stock[at] = Math.min(total, wanted * (1 + rules.reserveYears))
		spare[at] = (total - stock[at]!) / MONTHS
	}
}

function _settleNext({ economy, nation }: NationParams): void {
	const { openHead, openNext, prospects } = economy
	let best = NONE
	let beforeBest = NONE
	let most = 0
	let before = NONE
	for (let prospect = openHead[nation]!; prospect !== NONE; prospect = openNext[prospect]!) {
		const room = prospects.size[prospect]! * _roomOn({ economy, nation, prospect })
		if (room > most) {
			most = room
			best = prospect
			beforeBest = before
		}
		before = prospect
	}
	if (best === NONE) return
	if (beforeBest === NONE) openHead[nation] = openNext[best]!
	else openNext[beforeBest] = openNext[best]!
	_found({ economy, nation, prospect: best })
}

function _runNation({ economy, nation }: NationParams): void {
	const { stock, made, need, capacity, home, next, rules } = economy
	const at = nation * COUNT
	const goodsRunning = _running({ economy, nation }, GOODS)
	const alloysRunning = _running({ economy, nation }, ALLOYS)
	for (let ware = 0; ware < COUNT; ware++) {
		pools[ware] = stock[at + ware]!
		made[at + ware] = 0
		need[at + ware] = 0
		capacity[at + ware] = 0
	}
	for (let colony = home[nation]!; colony !== NONE; colony = next[colony]!) {
		_work({ economy, colony, at, goodsRunning, alloysRunning })
		_live({ economy, colony, at })
	}
	_runStations({ economy, nation })
	_manufacture({ economy, nation })
	_store({ economy, nation })
	_settleNext({ economy, nation })
	if ((economy.year + nation) % rules.reviewYears === 0) SPECIALTIES.review({ economy, nation })
}

function create({ world, prospects, rules = RULES.DEFAULT }: EconomyParams): Economy {
	const nations = world.galaxy.homes.length
	const worlds = prospects.size.length + nations
	const perNation = () => new Float64Array(nations * COUNT)
	const economy: Economy = {
		world,
		prospects,
		rules,
		year: 0,
		seen: 0,
		colonies: 0,
		home: new Int32Array(nations).fill(NONE),
		openHead: new Int32Array(nations).fill(NONE),
		openNext: new Int32Array(prospects.size.length),
		next: new Int32Array(worlds),
		distance: new Float32Array(worlds),
		room: new Float32Array(worlds),
		mostPeople: new Float32Array(worlds),
		hardship: new Float32Array(worlds),
		ceiling: new Float32Array(worlds * COUNT),
		specialty: new Int8Array(worlds),
		people: new Float64Array(worlds),
		stability: new Float32Array(worlds),
		output: new Float32Array(worlds),
		stations: perNation(),
		stock: perNation(),
		made: perNation(),
		need: perNation(),
		met: perNation(),
		spare: perNation(),
		capacity: perNation(),
	}
	for (let nation = 0; nation < nations; nation++) _settleHome({ economy, nation })
	return economy
}

function advance({ economy, years }: AdvanceParams): void {
	const { world, home } = economy
	for (let step = 0; step < years; step++) {
		_annex(economy)
		for (let nation = 0; nation < home.length; nation++) _runNation({ economy, nation })
		economy.year++
		WORLD.advance({ world, days: CALENDAR.DAYS_PER_YEAR })
	}
}

export const ECONOMY = { NONE, create, advance }
