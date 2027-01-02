import type { StarType } from "@/model/star/spectrum/types"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"
import { SERIES } from "@/shared/series"

const IDS = ["O", "B", "A", "F", "G", "K", "M", "L", "T", "Y", "D", "NS", "BH"] as const
const O = 0
const B = 1
const A = 2
const F = 3
const G = 4
const K = 5
const M = 6
const L = 7
const T = 8
const Y = 9
const WHITE_DWARF = 10
const NEUTRON_STAR = 11
const BLACK_HOLE = 12

const LUMINOSITY_IDS = ["Ia", "Ib", "II", "III", "IV", "V", "VI", "ordinary", "pulsar", "magnetar"] as const
const IA = 0
const IB = 1
const II = 2
const III = 3
const IV = 4
const V = 5
const VI = 6
const ORDINARY = 7
const PULSAR = 8
const MAGNETAR = 9

const MASS = [
	Float64Array.of(200, 80, 60, 30, 20, 15, 13, 12, 12, 13, 14, 18, 20, 25, 30),
	Float64Array.of(150, 60, 40, 25, 15, 13, 12, 10, 10, 11, 12, 13, 15, 20, 25),
	Float64Array.of(130, 40, 30, 20, 14, 11, 10, 8, 8, 10, 10, 12, 14, 16, 18),
	Float64Array.of(110, 30, 20, 10, 8, 6, 4, 3, 2.5, 2.4, 1.1, 1.5, 1.8, 2.4, 8),
	Float64Array.of(20, 20, 20, 10, 4, 2.3, 2, 1.5, 1.7, 1.2, 1.5, 1.5, 1.5, 1.5, 1.5),
	Float64Array.of(90, 60, 18, 5, 2.2, 1.8, 1.5, 1.3, 1.08, 0.9, 0.8, 0.7, 0.5, 0.16, 0.08, 0.06, 0.05, 0.04, 0.025, 0.013),
	Float64Array.of(2, 1.5, 0.5, 0.4, 0.4, 0.5, 0.6, 0.7, 0.8, 0.7, 0.6, 0.5, 0.4, 0.12, 0.075),
]
const DIAMETER = [
	Float64Array.of(25, 22, 20, 60, 120, 180, 210, 280, 330, 360, 420, 600, 900, 1200, 1800),
	Float64Array.of(24, 20, 14, 25, 50, 75, 85, 115, 135, 150, 180, 260, 380, 600, 800),
	Float64Array.of(22, 18, 12, 14, 30, 45, 50, 66, 77, 90, 110, 160, 230, 350, 500),
	Float64Array.of(21, 15, 10, 6, 5, 5, 5, 5, 10, 15, 20, 40, 60, 100, 200),
	Float64Array.of(8, 8, 8, 5, 4, 3, 3, 2, 3, 4, 6, 6, 6, 6, 6),
	Float64Array.of(20, 12, 7, 3.5, 2.2, 2, 1.7, 1.5, 1.04, 0.95, 0.9, 0.8, 0.7, 0.2, 0.1, 0.08, 0.09, 0.11, 0.1, 0.1),
	Float64Array.of(0.18, 0.18, 0.2, 0.5, 0.5, 0.6, 0.6, 0.8, 0.8, 0.7, 0.6, 0.5, 0.4, 0.1, 0.08),
]
const CLEARED = [
	Float64Array.of(0.63, 0.55, 0.5, 1.67, 3.34, 4.17, 4.42, 5, 5.21, 5.34, 5.59, 6.17, 6.8, 7.2, 7.8),
	Float64Array.of(0.6, 0.5, 0.35, 0.63, 1.4, 2.17, 2.5, 3.25, 3.59, 3.84, 4.17, 4.84, 5.42, 6.17, 6.59),
	Float64Array.of(0.55, 0.45, 0.3, 0.35, 0.75, 1.17, 1.33, 1.87, 2.24, 2.67, 3.17, 4, 4.59, 5.3, 5.92),
	Float64Array.of(0.53, 0.38, 0.25, 0.15, 0.13, 0.13, 0.13, 0.13, 0.25, 0.38, 0.5, 1, 1.68, 3, 4.34),
	Float64Array.of(0.2, 0.2, 0.2, 0.13, 0.1, 0.07, 0.07, 0.06, 0.07, 0.1, 0.15, 0.15, 0.15, 0.15, 0.15),
	Float64Array.of(0.5, 0.3, 0.18, 0.09, 0.06, 0.05, 0.04, 0.03, 0.03, 0.02, 0.02, 0.02, 0.02, 0.01, 0.01),
	Float64Array.of(0.01, 0.01, 0.01, 0.01, 0.015, 0.015, 0.015, 0.015, 0.02, 0.02, 0.02, 0.01, 0.01, 0.01, 0.01),
]
const TEMPERATURE = Float64Array.of(50000, 40000, 30000, 15000, 10000, 8000, 7500, 6500, 5920, 5600, 5200, 4400, 3700, 3000, 2400, 1850, 1300, 900, 550, 300)
const SUNLIKE_ODDS = Float64Array.of(2, 4, 3)
const BROWN_DWARF_CLEARED = 0.005
const REMNANT_CLEARED = 0.001

function isMainSequence(spectral: number): boolean {
	return spectral <= M
}

function isBrownDwarf(spectral: number): boolean {
	return spectral >= L && spectral <= Y
}

function isRemnant(spectral: number): boolean {
	return spectral >= WHITE_DWARF
}

function isGiant(luminosityClass: number): boolean {
	return luminosityClass <= III
}

function _position({ spectral, subtype }: StarType): number {
	return 2 * spectral + (2 * subtype) / 9
}

function mass(type: StarType): number {
	return SERIES.at({ values: MASS[type.luminosityClass]!, position: _position(type) })
}

function diameter(type: StarType): number {
	return SERIES.at({ values: DIAMETER[type.luminosityClass]!, position: _position(type) })
}

function temperature(type: StarType): number {
	return SERIES.at({ values: TEMPERATURE, position: _position(type) })
}

function cleared(type: StarType): number {
	if (isRemnant(type.spectral)) return REMNANT_CLEARED
	if (isBrownDwarf(type.spectral)) return BROWN_DWARF_CLEARED
	return SERIES.at({ values: CLEARED[type.luminosityClass]!, position: _position(type) })
}

function _rollEvolved(rng: Rng): number {
	const roll = DICE.two(rng)
	if (roll <= 5) return VI
	if (roll <= 8) return IV
	if (roll <= 10) return III
	const giant = DICE.two(rng)
	if (giant <= 8) return III
	if (giant <= 10) return II
	return giant === 11 ? IB : IA
}

function _rollHot({ rng, luminosityClass }: { rng: Rng; luminosityClass: number }): number {
	const roll = DICE.two(rng)
	if (roll <= 9 && luminosityClass !== VI) return A
	return roll <= 11 || luminosityClass === IV ? B : O
}

function _subtype({ rng, spectral }: { rng: Rng; spectral: number }): number {
	const subtype = rng.randint({ min: 0, max: 9 })
	return spectral === K && subtype > 4 ? subtype - 5 : subtype
}

function roll(rng: Rng): StarType {
	let result = DICE.two(rng)
	let luminosityClass = V
	if (result <= 3) {
		result = DICE.two(rng) + 2
		luminosityClass = _rollEvolved(rng)
	}
	if (result <= 6 && (luminosityClass === IV || luminosityClass === III)) result += 5
	let spectral = G
	if (result <= 6) spectral = M
	else if (result <= 8) spectral = K
	else if (result === 11) spectral = luminosityClass === VI ? G : F
	else if (result === 12) spectral = _rollHot({ rng, luminosityClass })
	return { spectral, luminosityClass, subtype: _subtype({ rng, spectral }) }
}

function rollSunlike(rng: Rng): StarType {
	const spectral = F + rng.weighted(SUNLIKE_ODDS)
	return { spectral, luminosityClass: V, subtype: _subtype({ rng, spectral }) }
}

function rollBrownDwarf(rng: Rng): StarType {
	return { spectral: rng.randint({ min: L, max: Y }), luminosityClass: V, subtype: rng.randint({ min: 0, max: 9 }) }
}

export const SPECTRUM = {
	IDS,
	F,
	K,
	M,
	L,
	T,
	Y,
	WHITE_DWARF,
	NEUTRON_STAR,
	BLACK_HOLE,
	LUMINOSITY_IDS,
	II,
	III,
	IV,
	V,
	VI,
	ORDINARY,
	PULSAR,
	MAGNETAR,
	isMainSequence,
	isBrownDwarf,
	isRemnant,
	isGiant,
	mass,
	diameter,
	temperature,
	cleared,
	roll,
	rollSunlike,
	rollBrownDwarf,
}
