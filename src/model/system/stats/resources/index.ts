import { DEPOSITS } from "@/model/system/deposits"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"

const MOST_NAMED = 2

function _held(ref: EntityRef): Uint8Array {
	if (!ENTITIES.isBelt(ref)) return DEPOSITS.of(ref)
	const asteroids = ENTITIES.sharersOf(ref).map((entity) => DEPOSITS.of({ ...ref, entity }))
	return Uint8Array.from(DEPOSITS.RESOURCES, (_, at) => asteroids.reduce((sum, amounts) => sum + amounts[at]!, 0))
}

function of(ref: EntityRef): Stat {
	const amounts = _held(ref)
	const held = DEPOSITS.RESOURCES.flatMap((resource, at) =>
		amounts[at]! > 0 ? [{ label: TEXT.capitalize(resource), value: String(amounts[at]), tint: { scale: "resource" as const, at } }] : [],
	)
	const named = held.map(({ label, value }) => `${label} ${value}`).join(", ")
	return {
		label: "Resources",
		value: held.length === 0 ? "None" : held.length > MOST_NAMED ? `${held.length} kinds` : named,
		tint: held[0]?.tint ?? { scale: "resource", at: DEPOSITS.RESOURCES.length },
		inputs: [
			...held,
			...(ENTITIES.isBelt(ref) ? [{ label: "Asteroids", value: String(ENTITIES.sharersOf(ref).length) }] : []),
			...(DEPOSITS.isHabitable(ref) ? [{ label: "Amounts", value: "A month, fully populated" }] : []),
			{ label: "Counts as", value: TEXT.capitalize(DEPOSITS.site(ref)) },
		],
	}
}

export const RESOURCE_STATS = { of }
