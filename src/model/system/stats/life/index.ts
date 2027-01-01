import { BIOSPHERE } from "@/model/biosphere"
import { HABITABILITY } from "@/model/habitability"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { FactorParams } from "@/model/system/stats/life/types"
import { SURVEY } from "@/model/system/survey"
import type { Stat, StatInput } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"

const MOST_ROLLED = 10

function _factors({ labels, modifiers }: FactorParams): StatInput[] {
	return labels.map((label, factor) => ({ label, value: TEXT.signed(modifiers[factor]!) })).filter((_, factor) => modifiers[factor] !== 0)
}

function _life(ref: EntityRef): Stat {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const { age } = ENTITIES.sunOf(ref)
	const ecology = worlds.ecology[row]!
	const stage = worlds.life[row]!
	const habitat = {
		age,
		air: worlds.air[row]!,
		thickness: worlds.thickness[row]!,
		hazards: worlds.hazards[row]!,
		liquid: worlds.liquid[row]!,
		kelvin: worlds.kelvin[row]!,
		hottest: worlds.hottest[row]!,
		coldest: worlds.coldest[row]!,
	}
	return {
		label: "Life",
		value: TEXT.capitalize(BIOSPHERE.STAGES[stage]!),
		inputs: [
			...(ecology === BIOSPHERE.NONE ? [] : [{ label: "Kind", value: TEXT.capitalize(BIOSPHERE.ECOLOGIES[ecology]!) }]),
			...(ecology === BIOSPHERE.ENGINEERED
				? []
				: [
						{ label: "Luck", value: `+ 0 to ${MOST_ROLLED}` },
						..._factors({ labels: BIOSPHERE.FACTORS, modifiers: BIOSPHERE.modifiers(habitat) }),
						{ label: "Chance of any life", value: TEXT.percent(BIOSPHERE.chance(habitat)) },
					]),
			{ label: "Stage", value: `${stage} of ${BIOSPHERE.STAGES.length - 1}` },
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
