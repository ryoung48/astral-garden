const IDS = ["O", "B", "A", "F", "G", "K", "M", "L", "T", "Y", "D", "NS", "BH"] as const
const L = 7
const Y = 9
const WHITE_DWARF = 10
const NEUTRON_STAR = 11
const BLACK_HOLE = 12

const LUMINOSITY_IDS = ["Ia", "Ib", "II", "III", "IV", "V", "VI", "ordinary", "pulsar", "magnetar"] as const
const II = 2
const III = 3
const IV = 4
const V = 5
const VI = 6
const PULSAR = 8
const MAGNETAR = 9

function isBrownDwarf(spectral: number): boolean {
	return spectral >= L && spectral <= Y
}

function isRemnant(spectral: number): boolean {
	return spectral >= WHITE_DWARF
}

function isGiant(luminosityClass: number): boolean {
	return luminosityClass <= III
}

export const SPECTRUM = { IDS, WHITE_DWARF, NEUTRON_STAR, BLACK_HOLE, LUMINOSITY_IDS, II, IV, V, VI, PULSAR, MAGNETAR, isBrownDwarf, isRemnant, isGiant }
