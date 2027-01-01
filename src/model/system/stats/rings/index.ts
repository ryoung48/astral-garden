import { RINGS } from "@/model/rings"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

function of(ref: EntityRef): Stat[] {
	const rings = ENTITIES.ringsOf(ref)
	if (!rings) return []
	const { kind, diameter } = ENTITIES.worldOf(ref)
	const odds = RINGS.oddsOf({ kind, protostar: ENTITIES.sunOf(ref).protostar })
	const radius = diameter / 2
	return [
		{
			label: "Rings",
			value: TEXT.capitalize(RINGS.TIERS[rings.tier]!),
			note: RINGS.NOTES[rings.tier]!,
			inputs: [
				{ label: "Inner edge", value: UNITS.km(rings.inner * radius) },
				{ label: "Outer edge", value: UNITS.km(rings.outer * radius) },
				{ label: "Planet's radius", value: UNITS.km(radius) },
				{ label: "Color", value: TEXT.capitalize(RINGS.TINTS[rings.tint]!) },
				{ label: "Light blocked", value: TEXT.percent(rings.opacity) },
				{ label: "Chance of rings like these", value: TEXT.percent(odds[rings.tier]! / odds.reduce((sum, weight) => sum + weight, 0)) },
			],
		},
	]
}

export const RING_STATS = { of }
