import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { HABITABILITY } from "@/model/habitability"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { FactorParams } from "@/model/system/stats/life/types"
import { SURVEY } from "@/model/system/survey"
import type { Stat, StatInput } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const MOST_ROLLED = 10
const ORIGINS = new Map([
	[BIOSPHERE.ENGINEERED, " It was put here on purpose, whatever the conditions."],
	[BIOSPHERE.HOMEWORLD, " A nation's people began here, so this is always so on a homeworld."],
])

function _factors({ labels, modifiers }: FactorParams): StatInput[] {
	return labels.map((label, factor) => ({ label, value: TEXT.signed(modifiers[factor]!) })).filter((_, factor) => modifiers[factor] !== 0)
}

function _life(ref: EntityRef): Stat {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const { age } = ENTITIES.sunOf(ref)
	const ecology = worlds.ecology[row]!
	const stage = worlds.life[row]!
	const air = worlds.air[row]!
	const habitat = {
		age,
		air,
		thickness: worlds.thickness[row]!,
		hazards: worlds.hazards[row]!,
		liquid: worlds.liquid[row]!,
		kelvin: worlds.kelvin[row]!,
		hottest: worlds.hottest[row]!,
		coldest: worlds.coldest[row]!,
	}
	const modifiers = BIOSPHERE.modifiers(habitat)
	const rolled = ecology !== BIOSPHERE.ENGINEERED && ecology !== BIOSPHERE.HOMEWORLD
	const origin = ORIGINS.get(ecology) ?? ""
	return {
		label: "Life",
		value: TEXT.capitalize(BIOSPHERE.STAGES[stage]!),
		note: `${BIOSPHERE.NOTES[stage]}${origin}`,
		inputs: [
			{ label: "Kind", value: TEXT.capitalize(BIOSPHERE.ECOLOGIES[ecology]!) },
			{ label: "Stage", value: `${stage} of ${BIOSPHERE.STAGES.length - 1}` },
			...(rolled
				? [
						{ label: "Luck", value: `+ 0 to ${MOST_ROLLED}` },
						..._factors({ labels: BIOSPHERE.FACTORS, modifiers }),
						{ label: "Chance of any life", value: TEXT.percent(BIOSPHERE.chance(habitat)) },
					]
				: []),
			{ label: "Air type", value: TEXT.capitalize(ATMOSPHERE.AIRS[air]!) },
			{ label: "Temperature", value: UNITS.celsius(habitat.kelvin) },
			{ label: "Age", value: UNITS.billionYears(age) },
		],
	}
}

function _habitability(ref: EntityRef): Stat {
	const setting = SURVEY.setting(ref)
	const modifiers = HABITABILITY.modifiers(setting)
	const score = HABITABILITY.score(setting)
	return {
		label: "Habitability",
		value: `${score}, ${HABITABILITY.label(score)}`,
		note: "How well people could live here without much help. 0 is hostile, and 9 or more is a garden world.",
		inputs: [
			{ label: "Starts at", value: String(HABITABILITY.BASE) },
			..._factors({ labels: HABITABILITY.FACTORS, modifiers }),
			{ label: "Score, never below 0", value: String(score) },
		],
	}
}

function of(ref: EntityRef): Stat[] {
	return [_life(ref), _habitability(ref)]
}

export const LIFE_STATS = { of }
