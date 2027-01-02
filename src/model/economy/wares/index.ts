import { DEPOSIT_CATALOG } from "@/model/system/deposits/catalog"

const { RESOURCES } = DEPOSIT_CATALOG
const LABELS = [...RESOURCES, "consumer goods", "alloys"] as const

export const WARES = {
	LABELS,
	COUNT: LABELS.length,
	ENERGY: LABELS.indexOf("energy"),
	MINERALS: LABELS.indexOf("minerals"),
	FOOD: LABELS.indexOf("food"),
	RESEARCH: LABELS.indexOf("physics research"),
	GOODS: LABELS.indexOf("consumer goods"),
	ALLOYS: LABELS.indexOf("alloys"),
}
