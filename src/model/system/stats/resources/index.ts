import { DEPOSITS } from "@/model/system/deposits"
import type { EntityRef } from "@/model/system/entities/types"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"

const MOST_NAMED = 2

function of(ref: EntityRef): Stat {
	const amounts = DEPOSITS.of(ref)
	const held = DEPOSITS.RESOURCES.flatMap((resource, at) =>
		amounts[at]! > 0 ? [{ label: TEXT.capitalize(resource), value: String(amounts[at]), tint: { scale: "resource" as const, at } }] : [],
	)
	const named = held.map(({ label, value }) => `${label} ${value}`).join(", ")
	return {
		label: "Resources",
		value: held.length === 0 ? "None" : held.length > MOST_NAMED ? `${held.length} kinds` : named,
		tint: held[0]?.tint ?? { scale: "resource", at: DEPOSITS.RESOURCES.length },
		inputs: [...held, { label: "Counts as", value: TEXT.capitalize(DEPOSITS.site(ref)) }],
	}
}

export const RESOURCE_STATS = { of }
