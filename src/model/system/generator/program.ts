import { GASES } from "@/model/gases"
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

function _table(name: string, values: Float64Array): string {
	return `const ${name} = array<f32, GASES>(${Array.from(values, (value) => value.toFixed(4)).join(", ")});`
}

const gases = [`const GASES = ${GASES.NAMES.length};`, _table("MOLAR", GASES.MOLAR), _table("BOILS", GASES.BOILS), _table("STEEP", GASES.STEEPNESS)].join("\n")
const climates = [layout, random, planets, gases, climate, spin]

const PARTS: Record<Stage, string[]> = {
	stars: [layout, random, pairs, stars],
	places: [layout, random, pairs, planets, places],
	moons: [...climates, moons],
	worlds: [...climates, worlds],
}
const ENTRY: Record<Stage, string> = { stars: "rollSystems", places: "placeBodies", moons: "addMoons", worlds: "settleWorlds" }

function source(stage: Stage): string {
	return PARTS[stage].join("\n").replace("return bitcast<u32>(diameter) ^ reverseBits(bitcast<u32>(mass));", "return u32(floor(diameter));").replace(HASHED_TEXT, (_, text: string) => `${RANDOM.hash(text)}u`)
}

export const PROGRAM = { ENTRY, source }
