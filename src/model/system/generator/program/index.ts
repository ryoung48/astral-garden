import { BIOSPHERE } from "@/model/biosphere"
import { CLIMATE } from "@/model/climate"
import { GASES } from "@/model/gases"
import { GEOLOGY } from "@/model/geology"
import { HABITABILITY } from "@/model/habitability"
import type { Stage } from "@/model/system/generator/types"
import { RANDOM } from "@/shared/random"
import climate from "./shader/climate.wgsl?raw"
import layout from "./shader/layout.wgsl?raw"
import moons from "./shader/moons.wgsl?raw"
import pairs from "./shader/pairs.wgsl?raw"
import places from "./shader/places.wgsl?raw"
import planets from "./shader/planets.wgsl?raw"
import random from "./shader/random.wgsl?raw"
import spin from "./shader/spin.wgsl?raw"
import stars from "./shader/stars.wgsl?raw"
import worlds from "./shader/worlds.wgsl?raw"

const HASHED_TEXT = /\bH\("([^"]+)"\)/g

function _table(name: string, values: Float64Array | Int8Array): string {
	const kind = values instanceof Float64Array ? "f32" : "i32"
	return `const ${name} = array<${kind}, ${values.length}>(${values.join(", ")});`
}

const shared = [
	`const GASES = ${GASES.NAMES.length};`,
	`const HEAVY_DENSITY = ${GEOLOGY.HEAVY_DENSITY}; const LIGHT_DENSITY = ${GEOLOGY.LIGHT_DENSITY};`,
	_table("MOLAR", GASES.MOLAR),
	_table("BOILS", GASES.BOILS),
	_table("STEEP", GASES.STEEPNESS),
	_table("FREEZING", CLIMATE.FREEZING),
	_table("BOILING", CLIMATE.BOILING),
	_table("BOILING_SHIFT", CLIMATE.BOILING_SHIFT),
	_table("CRITICAL", CLIMATE.CRITICAL),
	_table("AIRED", BIOSPHERE.AIR_MODIFIER),
	_table("BREATHED", BIOSPHERE.BREATHABLE_MODIFIER),
	_table("WETTED", BIOSPHERE.LIQUID_MODIFIER),
	_table("AIR_POINTS", HABITABILITY.AIR_MODIFIER),
	_table("CLEAN_POINTS", HABITABILITY.CLEAN_MODIFIER),
	_table("HAZARD_POINTS", HABITABILITY.HAZARD_MODIFIER),
	_table("LIQUID_POINTS", HABITABILITY.LIQUID_MODIFIER),
].join("\n")
const climates = [layout, random, planets, shared, climate, spin]

const PARTS: Record<Stage, string[]> = {
	stars: [layout, random, pairs, stars],
	places: [layout, random, pairs, planets, places],
	moons: [...climates, moons],
	worlds: [...climates, worlds],
}
const ENTRY: Record<Stage, string> = { stars: "rollSystems", places: "placeBodies", moons: "addMoons", worlds: "settleWorlds" }

function source(stage: Stage): string {
	return PARTS[stage].join("\n").replace(HASHED_TEXT, (_, text: string) => `${RANDOM.hash(text)}u`)
}

export const PROGRAM = { ENTRY, source }
