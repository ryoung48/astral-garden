import type { Catalog, CatalogRef, CatalogSource } from "@/model/catalog/types"
import type { StatInput } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const PREFIX = "AG"
const DEGREES = 360
const PERCENTS = 100

function create({ positions, radius }: CatalogSource): Catalog {
	const count = positions.length / 2
	const catalog = { degrees: new Uint16Array(count), percent: new Uint8Array(count), shared: new Uint16Array(count) }
	const used = new Uint16Array(DEGREES * PERCENTS)
	for (let system = 0; system < count; system++) {
		const x = positions[2 * system]!
		const y = positions[2 * system + 1]!
		const degrees = Math.floor((Math.atan2(y, x) / (2 * Math.PI) + 1) * DEGREES) % DEGREES
		const percent = Math.min(PERCENTS - 1, Math.floor((Math.hypot(x, y) / radius) * PERCENTS))
		catalog.degrees[system] = degrees
		catalog.percent[system] = percent
		catalog.shared[system] = used[degrees * PERCENTS + percent]!++
	}
	return catalog
}

function designation({ catalog, system }: CatalogRef): string {
	const shared = catalog.shared[system]!
	const spot = `${PREFIX} ${String(catalog.degrees[system]).padStart(3, "0")}-${String(catalog.percent[system]).padStart(2, "0")}`
	return shared === 0 ? spot : `${spot}-${shared + 1}`
}

function inputs({ catalog, system }: CatalogRef): StatInput[] {
	return [
		{ label: "Atlas", value: "Astral Garden" },
		{ label: "Angle around the core", value: UNITS.degrees(catalog.degrees[system]!) },
		{ label: "Distance to the rim", value: TEXT.percent(catalog.percent[system]! / PERCENTS) },
		{ label: "Number at this spot", value: String(catalog.shared[system]! + 1) },
	]
}

export const CATALOG = { create, designation, inputs }
