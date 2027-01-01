import { ATMOSPHERE } from "@/model/atmosphere"
import { BIOSPHERE } from "@/model/biosphere"
import { HABITABILITY } from "@/model/habitability"
import { PLANET } from "@/model/planet"
import { SURVEY } from "@/model/system/survey"
import type { System } from "@/model/system/types"
import type { Rng } from "@/shared/random/types"

const TECTONIC = PLANET.type("tectonic")
const SMALLEST = 7
const LARGEST = 9
const LONGEST_DAY = 72

function rollSize(rng: Rng): number {
	return rng.randint({ min: SMALLEST, max: LARGEST })
}

function bodyOf({ bodies }: System): number {
	return bodies.ecology.subarray(0, bodies.count).indexOf(BIOSPHERE.HOMEWORLD)
}

function thrives(system: System): boolean {
	const body = bodyOf(system)
	if (body < 0 || system.bodies.type[body] !== TECTONIC) return false
	const setting = SURVEY.setting({ system, entity: system.stars.count + body })
	return (
		setting.air === ATMOSPHERE.BREATHABLE &&
		setting.hazards === 0 &&
		system.bodies.day[body]! <= LONGEST_DAY &&
		BIOSPHERE.isTemperate(setting.kelvin) &&
		HABITABILITY.isGarden(HABITABILITY.score(setting))
	)
}

export const HOMEWORLD = { TECTONIC, rollSize, bodyOf, thrives }
