import type { Rules } from "@/model/economy/rules/types"

const DEFAULT: Rules = {
	// People, in billions. Size 8 is Earth.
	peoplePerSize: 1.25,
	lushRoom: 1.1,
	gardenRoom: 1,
	suitableRoom: 0.8,
	patchyRoom: 0.5,
	// Above 0, marginal worlds can be settled too, whatever their climate.
	marginalRoom: 0,
	strangeClimate: 0.2,
	settlers: 0.1,
	growth: 0.03,
	starvation: 0.05,
	// Every homeworld is the same: its first month makes about 41 energy, 29 minerals, 54 food, 22 goods, 8 alloys and 11 research.
	homeSize: 8,
	homeFullness: 0.6,
	homeEnergy: 80,
	homeMinerals: 56,
	homeFood: 104,
	// Output a month. A world makes its maximum times fullness to the power of crowding.
	crowding: 1.3,
	goodsPerSize: 1.8,
	alloysPerSize: 0.65,
	researchPerSize: 2.7,
	rawSpecialty: 1.6,
	industrySpecialty: 10,
	researchSpecialty: 4,
	mixedSpecialty: 3,
	// Upkeep a month.
	foodPerBillion: 5,
	goodsPerBillion: 3,
	hardshipGoods: 1,
	energyPerOutput: 0.28,
	energyPerStationOutput: 0.28,
	mineralsPerGoods: 1,
	mineralsPerAlloy: 2,
	alloysPerStarbase: 0.25,
	leastOutput: 0.5,
	startYears: 2,
	reserveYears: 3,
	// Stability runs from 0 to 100.
	calm: 25,
	goodsCalm: 50,
	hungerCalm: 25,
	distanceCalm: 0.1,
	calmStep: 5,
	// How often an empire gives one colony a new specialty, and how much slack it wants.
	reviewYears: 5,
	margin: 1.2,
}

function _isRule(name: string): name is keyof Rules {
	return name in DEFAULT
}

function from(changes: Record<string, string>): Rules {
	const rules = { ...DEFAULT }
	for (const [name, text] of Object.entries(changes)) {
		const value = Number(text)
		if (!_isRule(name) || text === "" || !Number.isFinite(value)) throw new Error(`no such rule: ${name}=${text}`)
		rules[name] = value
	}
	return rules
}

export const RULES = { DEFAULT, from }
