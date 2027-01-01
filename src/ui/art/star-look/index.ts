import { SPECTRUM } from "@/model/star/spectrum"
import type { StarRef } from "@/model/star/types"
import type { Look } from "@/ui/art/star-look/types"

const LOOKS: Look[] = ["o", "b", "a", "f", "g", "k", "m", "brownDwarf", "brownDwarf", "brownDwarf", "whiteDwarf", "neutronStar", "blackHole"]

function of({ stars, star }: StarRef): Look {
	const spectral = stars.spectral[star]!
	const luminosityClass = stars.luminosityClass[star]!
	if (luminosityClass === SPECTRUM.PULSAR) return "pulsar"
	if (luminosityClass === SPECTRUM.MAGNETAR) return "magnetar"
	if (SPECTRUM.isGiant(luminosityClass) && spectral >= SPECTRUM.K) return "redGiant"
	return LOOKS[spectral]!
}

export const STAR_LOOK = { of }
