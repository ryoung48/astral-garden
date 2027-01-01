import type { Word, WordParams } from "@/model/pasta/types"

const KELVIN = 273.15
const CRYOGENIC = -100
const COLD = 5
const COLD_WINTER = 0
const COOL_WINTER = 17
const HOT_SUMMER = 40
const TORRID_SUMMER = 60
const BOILING_SUMMER = 90
const SCORCHING = 100

const WORDS = ["cryogenic", "frozen", "cold", "temperate", "tropical", "superseasonal", "hyperseasonal", "hot", "torrid", "boiling", "scorching"] as const

function word({ kelvin, hottest, coldest }: WordParams): Word {
	const average = kelvin - KELVIN
	const summer = hottest - KELVIN
	const winter = coldest - KELVIN
	if (summer < 0) return average < CRYOGENIC ? "cryogenic" : "frozen"
	if (winter > SCORCHING) return "scorching"
	const mild = winter > COOL_WINTER
	if (summer < HOT_SUMMER) return mild ? "tropical" : average < COLD ? "cold" : "temperate"
	if (mild) return summer > BOILING_SUMMER ? "boiling" : summer > TORRID_SUMMER ? "torrid" : "hot"
	return summer > TORRID_SUMMER || winter < COLD_WINTER ? "hyperseasonal" : "superseasonal"
}

export const PASTA = { WORDS, word }
