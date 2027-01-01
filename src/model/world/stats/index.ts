import { CALENDAR } from "@/model/calendar"
import { CLAIM } from "@/model/claim"
import { NATION } from "@/model/nation"
import type { NationStatParams } from "@/model/world/stats/types"
import type { Snapshot } from "@/model/world/types"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"

const PHASES = ["Surveying", "Building outpost"]

function date({ day }: Snapshot): Stat {
	return {
		label: "Date",
		value: CALENDAR.label(day),
		inputs: [
			{ label: "Start year", value: String(CALENDAR.START_YEAR) },
			{ label: "Days elapsed", value: String(day) },
			{ label: "Days per year", value: String(CALENDAR.DAYS_PER_YEAR) },
		],
	}
}

function claimed({ owner, held, target }: Snapshot): Stat {
	const owned = held.reduce((sum, count) => sum + count, 0)
	return {
		label: "Owned",
		value: `${owned} / ${owner.length}`,
		inputs: [
			{ label: "Nations", value: String(held.length) },
			{ label: "Capitals", value: String(held.length) },
			{ label: "Claimed since start", value: `+${owned - held.length}` },
			{ label: "Being claimed", value: String(target.filter((system) => system !== CLAIM.NONE).length) },
			{ label: "Unowned", value: String(owner.length - owned) },
		],
	}
}

function nation({ snapshot, nation: index }: NationStatParams): Stat {
	const held = snapshot.held[index]!
	const target = snapshot.target[index]!
	const inputs = [
		{ label: "Systems owned", value: String(held) },
		{ label: "Power per system", value: `× ${NATION.POWER_PER_SYSTEM}` },
	]
	if (target === CLAIM.NONE) inputs.push({ label: "Claim", value: "No unowned neighbor" })
	else {
		const bodies = snapshot.bodies[target]!
		const elapsed = snapshot.day - snapshot.began[index]!
		const { phase, share } = CLAIM.progress({ elapsed, bodies })
		inputs.push(
			{ label: PHASES[phase]!, value: TEXT.percent(share) },
			{ label: "Bodies in target", value: String(bodies) },
			{ label: "Survey days per body", value: `× ${CLAIM.SURVEY_DAYS_PER_BODY}` },
			{ label: "Survey", value: `${CLAIM.surveyDays(bodies)} days` },
			{ label: "Outpost", value: `+ ${CLAIM.OUTPOST_DAYS} days` },
			{ label: "Elapsed", value: `${elapsed} / ${CLAIM.totalDays(bodies)}` },
		)
	}
	return { label: NATION.name(index), value: String(NATION.power(held)), inputs }
}

export const WORLD_STATS = { date, claimed, nation }
