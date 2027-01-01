import { PASTA } from "@/model/pasta"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { ClimateBar } from "@/model/system/stats/climates/types"
import { SURVEY } from "@/model/system/survey"
import type { Zone } from "@/model/weather/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const _shares = ({ names, zones }: { names: readonly string[]; zones: Zone[] }) =>
	zones.map(({ zone, share, coldest, hottest }) => {
		const label = TEXT.capitalize(names[zone]!)
		const value = TEXT.percent(share)
		return {
			zone,
			share,
			label,
			value,
			inputs: [
				{ label, value },
				{ label: "Coldest month", value: UNITS.celsius(coldest) },
				{ label: "Warmest month", value: UNITS.celsius(hottest) },
			],
		}
	})

function of(ref: EntityRef): ClimateBar[] {
	if (ENTITIES.isStar(ref) || ENTITIES.isBelt(ref)) return []
	const { land, sea } = SURVEY.weather(ref)
	const bars: ClimateBar[] = [
		{ label: "Land", shares: _shares({ names: PASTA.LAND, zones: land }) },
		{ label: "Sea", shares: _shares({ names: PASTA.SEA, zones: sea }) },
	]
	return bars.filter(({ shares }) => shares.length > 0)
}

export const CLIMATE_STATS = { of }
