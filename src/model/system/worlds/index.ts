import { STAR } from "@/model/star"
import { SPECTRUM } from "@/model/star/spectrum"
import { REGIONS } from "@/model/system/regions"
import type { Counts, CountsParams, SpreadParams, Worlds, WorldsParams } from "@/model/system/worlds/types"
import { DICE } from "@/shared/dice"

const GIANTS_BY_ROLL = Uint8Array.of(1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 6)
const BELTS_BY_ROLL = Uint8Array.of(1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3)

function _byRoll({ table, roll }: { table: Uint8Array; roll: number }): number {
	return table[Math.max(0, Math.min(table.length - 1, roll))]!
}

function _remnantKeepsWorlds({ rng, stars }: CountsParams): boolean {
	const roll = DICE.two(rng)
	const present = stars.spectral.subarray(0, stars.count)
	let modifier = 0
	if (present.filter(SPECTRUM.isRemnant).length >= 2) modifier -= 2
	if (present.includes(SPECTRUM.NEUTRON_STAR)) modifier -= 2
	if (present.includes(SPECTRUM.BLACK_HOLE)) modifier -= 4
	return roll === 12 || roll + modifier >= 8
}

function _counts({ rng, stars }: CountsParams): Counts {
	const spectral = stars.spectral[0]!
	const dead = SPECTRUM.isRemnant(spectral)
	if (dead && !_remnantKeepsWorlds({ rng, stars })) return { giants: 0, belts: 0, rocky: 0 }
	const remnants = stars.spectral.subarray(0, stars.count).filter(SPECTRUM.isRemnant).length
	let giants = 0
	if (DICE.two(rng) < (dead ? 6 : 10)) {
		let roll = DICE.two(rng) - remnants
		if (stars.count === 1 && stars.luminosityClass[0] === SPECTRUM.V) roll += 1
		if (dead || SPECTRUM.isBrownDwarf(spectral)) roll -= 2
		if (stars.count >= 4) roll -= 1
		giants = _byRoll({ table: GIANTS_BY_ROLL, roll })
	}
	const primary = { stars, star: 0 }
	const primordial = STAR.isPrimordial(primary)
	let belts = 0
	if (DICE.two(rng) >= (dead ? 6 : 8) - (primordial ? 4 : 0)) {
		let roll = DICE.two(rng) + remnants
		if (giants > 0) roll += 1
		if (STAR.isProtostar(primary)) roll += 3
		if (primordial) roll += 2
		if (dead) roll += 1
		if (stars.count >= 2) roll += 1
		belts = _byRoll({ table: BELTS_BY_ROLL, roll })
	}
	const base = (dead ? DICE.one(rng) : DICE.two(rng)) - 2 - remnants
	const extra = rng.randint({ min: 1, max: 3 })
	return { giants, belts, rocky: base < 3 ? extra + 2 : base + extra - 1 }
}

function _spread({ total, widths }: SpreadParams): Int32Array {
	const all = widths.reduce((sum, width) => sum + width, 0)
	let left = total
	return Int32Array.from(widths, (width, region) => {
		const share = region === widths.length - 1 ? left : total * (width / all)
		const given = region === 0 ? Math.ceil(share) : Math.floor(share)
		left -= given
		return given
	})
}

function allocate({ rng, stars, regions }: WorldsParams): Worlds {
	const widths = Float64Array.from({ length: regions.count }, (_, region) => REGIONS.width({ regions, region }))
	const { giants, belts, rocky } = _counts({ rng, stars })
	return { giants: _spread({ total: giants, widths }), belts: _spread({ total: belts, widths }), rocky: _spread({ total: rocky, widths }) }
}

export const WORLDS = { allocate }
