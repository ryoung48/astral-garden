import { BIOSPHERE } from "@/model/biosphere"
import { HABITABILITY } from "@/model/habitability"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { SettleParams, StageParams, TameParams } from "@/model/system/natives/types"
import { SURVEY } from "@/model/system/survey"
import type { System } from "@/model/system/types"
import { RANDOM } from "@/shared/random"

// Brings living primitives to about 25 per 1,000 systems, the rate measured in Stellaris.
const PLACED_CHANCE = 0.47
const LEAST_RANK = HABITABILITY.LABELS.indexOf("habitable in places")
const HOSTILE = HABITABILITY.LABELS.indexOf("hostile")
const NOWHERE = -1
const KINDS = ["primitives", "pre-sapients"] as const
const NONE = -1
const PRIMITIVES = 0
const PRE_SAPIENTS = 1

function _write({ ref, stage }: StageParams): void {
	const { worlds, row } = ENTITIES.rowOf(ref)
	worlds.life[row] = stage.life
	worlds.luck[row] = stage.luck
}

function _tame({ system, rng }: TameParams): boolean {
	let thinking = false
	for (let entity = system.stars.count; entity < ENTITIES.count(system); entity++) {
		const ref = { system, entity }
		const { worlds, row } = ENTITIES.rowOf(ref)
		if (worlds.life[row]! < BIOSPHERE.NEAR_SAPIENCE) continue
		if (HABITABILITY.rank(SURVEY.habitability(ref)) > HOSTILE) thinking = true
		else _write({ ref, stage: BIOSPHERE.tame({ rng: rng(entity), habitat: SURVEY.habitat(ref) }) })
	}
	return thinking
}

function _cradle(system: System): number {
	let best = NOWHERE
	let most = 0
	for (let entity = system.stars.count; entity < ENTITIES.count(system); entity++) {
		const ref = { system, entity }
		const { worlds, row } = ENTITIES.rowOf(ref)
		if (worlds.ecology[row]! < BIOSPHERE.MISCIBLE || !BIOSPHERE.couldThink(SURVEY.habitat(ref))) continue
		const score = SURVEY.habitability(ref)
		if (score <= most || HABITABILITY.rank(score) < LEAST_RANK) continue
		best = entity
		most = score
	}
	return best
}

function settle({ system, seed, capital }: SettleParams): void {
	const stream = (stage: string) => RANDOM.create(RANDOM.seedToNumber(`natives-${stage}:${seed}`))
	const thinking = _tame({ system, rng: (entity) => stream(`tamed:${entity}`) })
	if (thinking || capital || stream("placed").random() >= PLACED_CHANCE) return
	const entity = _cradle(system)
	if (entity === NOWHERE) return
	const ref = { system, entity }
	_write({ ref, stage: BIOSPHERE.awaken(SURVEY.habitat(ref)) })
}

function kindOf(ref: EntityRef): number {
	if (ENTITIES.isStar(ref)) return NONE
	const { worlds, row } = ENTITIES.rowOf(ref)
	const ecology = worlds.ecology[row]
	if (ecology === BIOSPHERE.REMNANTS || ecology === BIOSPHERE.HOMEWORLD) return NONE
	const life = worlds.life[row]
	return life === BIOSPHERE.SAPIENCE ? PRIMITIVES : life === BIOSPHERE.NEAR_SAPIENCE ? PRE_SAPIENTS : NONE
}

export const NATIVES = { KINDS, NONE, PRIMITIVES, settle, kindOf }
