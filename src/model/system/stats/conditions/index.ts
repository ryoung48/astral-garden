import { ATMOSPHERE } from "@/model/atmosphere"
import { CLIMATE } from "@/model/climate"
import { MAKEUP } from "@/model/climate/makeup"
import { GASES } from "@/model/gases"
import { ORBIT } from "@/model/orbit"
import { PASTA } from "@/model/pasta"
import { PLANET } from "@/model/planet"
import { CONDITIONS } from "@/model/system/conditions"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import type { AirParams, InsideParams, TemperatureParams } from "@/model/system/stats/conditions/types"
import { GROUND_STATS } from "@/model/system/stats/ground"
import type { Stat, StatInput, Tint } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { UNITS } from "@/shared/units"

const MAIN_GASES = 2
const LEAST_MAIN_SHARE = 0.005
const SPECIAL_SURFACES = { [MAKEUP.DEEP]: "Deep ocean", [MAKEUP.MOLTEN]: "Molten", [MAKEUP.CORE]: "No surface" }

function _heat(kelvin: number): Pick<Required<StatInput>, "value" | "tint"> {
	return { value: UNITS.celsius(kelvin), tint: { scale: "temperature", at: kelvin } }
}

function _change(kelvin: number): Pick<Required<StatInput>, "value" | "tint"> {
	return { value: UNITS.warming(kelvin), tint: { scale: "warming", at: Math.round(kelvin) } }
}

function _inside({ worlds, row, warmth }: InsideParams): StatInput[] {
	const kelvin = worlds.kelvin[row]!
	const molten = worlds.liquid[row] === MAKEUP.MOLTEN
	const blanket = CONDITIONS.blanketOf({ worlds, row, luminosity: 0 })
	if (blanket === 1) {
		const source = worlds.kind[row] === PLANET.JOVIAN ? "Heat left from forming" : molten ? "Molten rock and seismic heat" : "Seismic heat"
		return [{ label: source, ..._change(kelvin - warmth) }]
	}
	const seismic = CONDITIONS.seismicOf({ worlds, row })
	const surface = (heat: number) => (heat ** 4 + warmth ** 4) ** 0.25
	const bare = surface(seismic)
	const covered = surface(seismic * blanket)
	return [
		{ label: "Seismic heat", ..._change(bare - warmth) },
		{ label: `Hydrogen blanket, × ${TEXT.figure(blanket)}`, ..._change(covered - bare) },
		...(molten ? [{ label: "Molten rock", ..._change(kelvin - covered) }] : []),
	]
}

function _temperature({ worlds, row, warmth, adrift }: TemperatureParams): Stat {
	const albedo = worlds.albedo[row]!
	const molten = worlds.liquid[row] === MAKEUP.MOLTEN
	const greenhouse = worlds.greenhouse[row]!
	const absorbed = warmth * (1 - albedo) ** 0.25
	const trapped = absorbed * (1 + greenhouse) ** 0.25
	const average = { label: "Average", ..._heat(worlds.kelvin[row]!) }
	return {
		label: "Temperature",
		value: TEXT.capitalize(PASTA.word({ kelvin: worlds.kelvin[row]!, hottest: worlds.hottest[row]!, coldest: worlds.coldest[row]! })),
		tint: { scale: "temperature", at: worlds.kelvin[row]! },
		inputs: adrift
			? [{ label: "Empty space", ..._heat(warmth) }, ..._inside({ worlds, row, warmth }), average]
			: [
					{ label: "Bare rock in this starlight", ..._heat(warmth) },
					{ label: `Light reflected, ${TEXT.percent(albedo)}`, ..._change(absorbed - warmth) },
					{ label: `Greenhouse, × ${TEXT.figure(1 + greenhouse)}`, ..._change(trapped - absorbed) },
					{
						label: molten ? "Molten rock and seismic heat" : "Seismic heat",
						..._change(worlds.kelvin[row]! - trapped),
					},
					average,
					{ label: "Hottest season", ..._heat(worlds.hottest[row]!) },
					{ label: "Coldest season", ..._heat(worlds.coldest[row]!) },
				],
	}
}

function _air({ worlds, row, warmth, age }: AirParams): Stat {
	const pressure = worlds.pressure[row]!
	const bulk = { diameter: worlds.diameter[row]!, mass: worlds.mass[row]! }
	const shares = GASES.mix({
		...bulk,
		warmth,
		age,
		pressure,
		type: worlds.type[row]!,
		material: worlds.material[row]!,
		air: worlds.air[row]!,
		thickness: worlds.thickness[row]!,
		oddity: worlds.oddity[row]!,
		hazards: worlds.hazards[row]!,
		greenhouse: worlds.greenhouse[row]!,
		chemistry: worlds.chemistry[row]!,
		liquid: worlds.liquid[row]!,
		water: worlds.water[row]!,
		kelvin: worlds.kelvin[row]!,
		life: worlds.life[row]!,
	})
	const dangers = GASES.dangers({ shares, pressure, air: worlds.air[row]! })
	const hazards = ATMOSPHERE.hazardNames(GASES.hazardsIn({ ...dangers, hazards: worlds.hazards[row]! }))
	const makeup: Tint = { scale: "air", at: ATMOSPHERE.codeOf({ air: worlds.air[row]!, thickness: worlds.thickness[row]!, tainted: hazards.length > 0 }) }
	const danger = (gas: number) => {
		const names = [GASES.NAMES[gas]!, ...(dangers.toxic.includes(gas) ? ["toxic"] : []), ...(dangers.flammable.includes(gas) ? ["flammable"] : [])]
		return TEXT.capitalize(names.join(", "))
	}
	const gases = GASES.ranked(shares).filter((gas) => shares[gas]! >= LEAST_MAIN_SHARE || dangers.toxic.includes(gas))
	const part = (gas: number): StatInput => ({
		label: danger(gas),
		value: `${TEXT.figure(shares[gas]! * 100)}%`,
		...(dangers.toxic.includes(gas) || dangers.flammable.includes(gas) ? { tint: { scale: "danger", at: 1 } } : {}),
	})
	return {
		label: "Atmosphere",
		value:
			gases
				.slice(0, MAIN_GASES)
				.filter((gas) => shares[gas]! >= LEAST_MAIN_SHARE)
				.map((gas) => `${GASES.FORMULAS[gas]} ${TEXT.percent(shares[gas]!)}`)
				.join(", ") || "None",
		tint: makeup,
		inputs: [
			{ label: "Type", value: TEXT.capitalize(ATMOSPHERE.AIRS[worlds.air[row]!]!), tint: makeup },
			{ label: "Thickness", value: TEXT.capitalize(ATMOSPHERE.THICKNESSES[worlds.thickness[row]!]!) },
			{ label: "Pressure", value: UNITS.bar(pressure) },
			...(gases.length > 0 ? [{ label: "Composition", value: "", parts: gases.map(part) }] : []),
			...(worlds.oddity[row] ? [{ label: "Oddity", value: TEXT.capitalize(ATMOSPHERE.ODDITIES[worlds.oddity[row]!]!) }] : []),
			{ label: "Hazards", value: hazards.length > 0 ? TEXT.capitalize(hazards.join(", ")) : "None", tint: { scale: "danger", at: Number(hazards.length > 0) } },
		],
	}
}

function _water(ref: EntityRef): Stat {
	const { worlds, row } = ENTITIES.rowOf(ref)
	const liquid = worlds.liquid[row]!
	const special = SPECIAL_SURFACES[liquid]
	const chemistry = worlds.chemistry[row]!
	const name = TEXT.capitalize(chemistry === MAKEUP.AMMONIA || chemistry === MAKEUP.METHANE ? MAKEUP.CHEMISTRIES[chemistry]! : "water")
	const freezing = CLIMATE.FREEZING[chemistry]!
	const state = worlds.coldest[row]! >= freezing ? "Liquid" : worlds.hottest[row]! < freezing ? "Ice" : "Ice and liquid"
	const dry = worlds.water[row] === 0
	const tint: Tint = { scale: "surface", at: liquid }
	const liquidInVacuum = worlds.air[row]! <= ATMOSPHERE.TRACE && state !== "Ice"
	return {
		label: "Hydrosphere",
		value: special ?? `${TEXT.percent(worlds.water[row]!)} ${name.toLowerCase()}`,
		tint,
		inputs: [
			{ label: "Surface covered", value: TEXT.percent(worlds.water[row]!), tint },
			...(dry || liquidInVacuum ? [] : [{ label: "State", value: state }]),
			...(dry ? [] : [{ label: `${name} freezes at`, ..._heat(freezing) }]),
			...(dry || worlds.air[row]! <= ATMOSPHERE.TRACE
				? []
				: [{ label: `${name} boils at`, ..._heat(CLIMATE.boiling({ chemistry, pressure: worlds.pressure[row]! })) }]),
			...(chemistry > MAKEUP.METHANE ? [{ label: "Rich in", value: TEXT.capitalize(MAKEUP.CHEMISTRIES[chemistry]!) }] : []),
			...GROUND_STATS.coverage(ref),
		],
	}
}

function of(ref: EntityRef): Stat[] {
	const at = ENTITIES.rowOf(ref)
	const sun = ENTITIES.sunOf(ref)
	const warmth = ORBIT.kelvin(sun)
	return [_air({ ...at, warmth, age: sun.age }), _temperature({ ...at, warmth, adrift: ENTITIES.isAdrift(ref.system) }), _water(ref)]
}

export const CONDITION_STATS = { of }
