import { BIOSPHERE } from "@/model/biosphere"
import { HABITABILITY } from "@/model/habitability"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { FactorParams } from "@/model/system/stats/life/types"
import { SURVEY } from "@/model/system/survey"
import type { Stat, StatInput, Tint } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"

const MOST_ROLLED = 10

function _factors({ labels, modifiers }: FactorParams): StatInput[] {
	return labels
		.map((label, factor): StatInput => ({ label, value: TEXT.signed(modifiers[factor]!), tint: { scale: "benefit", at: modifiers[factor]! } }))
		.filter((_, factor) => modifiers[factor] !== 0)
}

function _life(ref: EntityRef): Stat {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const { age } = ENTITIES.sunOf(ref)
	const ecology = worlds.ecology[row]!
	const stage = worlds.life[row]!
	const tint: Tint = { scale: "life", at: stage }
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
		tint,
		inputs: [
			...(ecology === BIOSPHERE.NONE ? [] : [{ label: "Kind", value: TEXT.capitalize(BIOSPHERE.ECOLOGIES[ecology]!) }]),
			...(ecology === BIOSPHERE.ENGINEERED || ecology === BIOSPHERE.HOMEWORLD
				? []
				: [
						{ label: "Luck", value: `+ 0 to ${MOST_ROLLED}`, tint: { scale: "benefit" as const, at: MOST_ROLLED } },
						..._factors({ labels: BIOSPHERE.FACTORS, modifiers: BIOSPHERE.modifiers(habitat) }),
						{ label: "Chance of any life", value: TEXT.percent(BIOSPHERE.chance(habitat)) },
					]),
			{ label: "Stage", value: `${stage} of ${BIOSPHERE.STAGES.length - 1}`, tint },
		],
	}
}

function _habitability(ref: EntityRef): Stat {
	const setting = SURVEY.setting(ref)
	const modifiers = HABITABILITY.modifiers(setting)
	const score = HABITABILITY.score(setting)
	const tint: Tint = { scale: "habitability", at: score }
	return {
		label: "Habitability",
		value: `${score}, ${HABITABILITY.label(score)}`,
		tint,
		inputs: [
			{ label: "Starts at", value: String(HABITABILITY.BASE), tint: { scale: "benefit", at: HABITABILITY.BASE } },
			..._factors({ labels: HABITABILITY.FACTORS, modifiers }),
			{ label: "Score, never below 0", value: String(score), tint },
		],
	}
}

function of(ref: EntityRef): Stat[] {
	return [_life(ref), _habitability(ref)]
}

export const LIFE_STATS = { of }
