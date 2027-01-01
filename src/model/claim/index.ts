import type { ClaimProgress, ProgressParams, TargetParams, TargetResult } from "@/model/claim/types"

const SURVEY_DAYS_PER_BODY = 60
const MIN_BODIES = 3
const MAX_BODIES = 9
const OUTPOST_DAYS = 360
const SURVEY = 0
const OUTPOST = 1
const NONE = -1

function surveyDays(bodies: number): number {
	return bodies * SURVEY_DAYS_PER_BODY
}

function totalDays(bodies: number): number {
	return surveyDays(bodies) + OUTPOST_DAYS
}

function progress({ elapsed, bodies }: ProgressParams): ClaimProgress {
	const survey = surveyDays(bodies)
	if (elapsed < survey) return { phase: SURVEY, share: elapsed / survey }
	return { phase: OUTPOST, share: Math.min(1, (elapsed - survey) / OUTPOST_DAYS) }
}

function target({ galaxy, owner, reserved, borderHead, borderNext, nation }: TargetParams): TargetResult {
	const { positions, laneAdjOffset, laneAdjList, homes } = galaxy
	const homeX = positions[2 * homes[nation]!]!
	const homeY = positions[2 * homes[nation]! + 1]!
	let best = NONE
	let source = NONE
	let nearest = Number.POSITIVE_INFINITY
	let previous = NONE
	for (let system = borderHead[nation]!; system !== NONE; system = borderNext[system]!) {
		let open = false
		for (let i = laneAdjOffset[system]!; i < laneAdjOffset[system + 1]!; i++) {
			const next = laneAdjList[i]!
			if (owner[next] !== NONE || reserved[next] === 1) continue
			open = true
			const distance = (positions[2 * next]! - homeX) ** 2 + (positions[2 * next + 1]! - homeY) ** 2
			if (distance < nearest || (distance === nearest && system < source)) {
				nearest = distance
				best = next
				source = system
			}
		}
		if (open) previous = system
		else if (previous === NONE) borderHead[nation] = borderNext[system]!
		else borderNext[previous] = borderNext[system]!
	}
	return { target: best, source }
}

export const CLAIM = {
	SURVEY_DAYS_PER_BODY,
	MIN_BODIES,
	MAX_BODIES,
	OUTPOST_DAYS,
	SURVEY,
	OUTPOST,
	NONE,
	surveyDays,
	totalDays,
	progress,
	target,
}
