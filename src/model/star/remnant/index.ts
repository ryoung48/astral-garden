import type { RemnantBodyParams, RemnantMassParams, RemnantParams } from "@/model/star/remnant/types"
import { SPECTRUM } from "@/model/star/spectrum"
import type { StarType } from "@/model/star/spectrum/types"
import { DICE } from "@/shared/dice"
import type { Rng } from "@/shared/random/types"

const NEUTRON_ODDS = Float64Array.of(75, 20, 5)
const HEAVIEST_COMPANION_SHARE = 0.9
const KM_PER_SUN = 1.4e6
const EVENT_HORIZON_KM = 2 * 2.953
const DISK_HORIZONS = 1e6

function type({ rng, spectral }: RemnantParams): StarType {
	const luminosityClass = spectral === SPECTRUM.NEUTRON_STAR ? SPECTRUM.ORDINARY + rng.weighted(NEUTRON_ODDS) : SPECTRUM.V
	return { spectral, luminosityClass, subtype: rng.randint({ min: 0, max: 9 }) }
}

function _blackHoleMass(rng: Rng): number {
	const roll = DICE.one(rng)
	const total = roll + (roll === 6 ? _blackHoleMass(rng) : 0)
	return 1.1 + total + rng.randint({ min: 1, max: 10 }) / 10
}

function mass({ rng, spectral, parentMass }: RemnantMassParams): number {
	if (spectral === SPECTRUM.BLACK_HOLE) return _blackHoleMass(rng)
	if (spectral === SPECTRUM.WHITE_DWARF) {
		return Math.min((DICE.two(rng) - 1) / 10 + rng.randint({ min: 1, max: 10 }) / 100, parentMass * HEAVIEST_COMPANION_SHARE)
	}
	const roll = DICE.one(rng)
	return 1 + roll / 10 + (roll === 6 ? (DICE.one(rng) - 1) / 10 : 0)
}

function temperature({ rng, spectral, mass: remnantMass }: RemnantBodyParams): number {
	return spectral === SPECTRUM.BLACK_HOLE ? 0 : (rng.randint({ min: 1000, max: 40_000 }) * remnantMass) / 0.6
}

function diameter({ rng, spectral, mass: remnantMass }: RemnantBodyParams): number {
	if (spectral === SPECTRUM.WHITE_DWARF) return 0.01 / remnantMass
	if (spectral === SPECTRUM.NEUTRON_STAR) return (19 + DICE.one(rng)) / KM_PER_SUN
	return ((EVENT_HORIZON_KM * DISK_HORIZONS) / KM_PER_SUN) * remnantMass * rng.uniform({ min: 0.75, max: 1.25 })
}

function diskLuminosity(rng: Rng): number {
	return rng.uniform({ min: 0.01, max: 10 })
}

export const REMNANT = { type, mass, temperature, diameter, diskLuminosity }
