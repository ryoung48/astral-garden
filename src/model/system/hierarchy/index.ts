import { ORBIT } from "@/model/orbit"
import { STAR } from "@/model/star"
import type { StarRef, Stars } from "@/model/star/types"
import type { PassParams, SiblingsParams, StabilityParams } from "@/model/system/hierarchy/types"

const STABLE_RATIO = 2.8

function _epistellarOf({ stars, star }: StarRef): number {
	for (let other = 1; other < stars.count; other++) if (stars.parent[other] === star && stars.role[other] === STAR.EPISTELLAR) return other
	return STAR.NO_PARENT
}

function pairMass({ stars, star }: StarRef): number {
	const close = _epistellarOf({ stars, star })
	return stars.mass[star]! + (close === STAR.NO_PARENT ? 0 : stars.mass[close]!)
}

function pairLuminosity({ stars, star }: StarRef): number {
	const close = _epistellarOf({ stars, star })
	return stars.luminosity[star]! + (close === STAR.NO_PARENT ? 0 : stars.luminosity[close]!)
}

function isClosePair(stars: Stars): boolean {
	if (stars.count < 2 || stars.count > 3 || stars.role[1] !== STAR.EPISTELLAR) return false
	return stars.count === 2 || stars.parent[2] === STAR.PRIMARY
}

function _stablePass({ axis, eccentricity, massRatio }: PassParams): number {
	return STABLE_RATIO * axis * (((1 + massRatio) * (1 + eccentricity)) / Math.sqrt(1 - eccentricity)) ** 0.4
}

function _settleTriple(stars: Stars): void {
	const eccentricity = stars.eccentricity[2]!
	const mass = stars.mass[0]! + stars.mass[1]!
	const reach = stars.axis[1]! * (1 + stars.eccentricity[1]!)
	const pass = Math.max(
		_stablePass({ axis: stars.axis[1]!, eccentricity, massRatio: stars.mass[2]! / mass }),
		(reach * stars.mass[1]!) / mass + STAR.closestPass({ stars, a: 0, b: 2 }),
		(reach * stars.mass[0]!) / mass + STAR.closestPass({ stars, a: 1, b: 2 }),
		stars.cleared[0]!,
	)
	stars.axis[2] = Math.max(stars.axis[2]!, pass / (1 - eccentricity))
}

function _separate({ stars, inner, outer }: SiblingsParams): void {
	const massRatio = pairMass({ stars, star: outer }) / (pairMass({ stars, star: 0 }) + pairMass({ stars, star: inner }))
	const eccentricity = stars.eccentricity[outer]!
	const reach = stars.axis[inner]! * (1 + stars.eccentricity[inner]!)
	stars.axis[outer] = Math.max(stars.axis[outer]!, _stablePass({ axis: stars.axis[inner]!, eccentricity, massRatio }), reach / (1 - eccentricity))
}

function _period({ stars, star }: StarRef): number {
	const parent = stars.parent[star]!
	const mass = stars.role[star] === STAR.EPISTELLAR ? stars.mass[parent]! + stars.mass[star]! : pairMass({ stars, star: parent }) + pairMass({ stars, star })
	return ORBIT.years({ axis: stars.axis[star]!, mass })
}

function settle(stars: Stars): void {
	if (stars.count === 3 && isClosePair(stars)) _settleTriple(stars)
	else {
		const siblings = Uint8Array.from({ length: stars.count }, (_, star) => star)
			.filter((star) => stars.parent[star] === STAR.PRIMARY)
			.sort((a, b) => stars.axis[a]! - stars.axis[b]!)
		for (let i = 1; i < siblings.length; i++) _separate({ stars, inner: siblings[i - 1]!, outer: siblings[i]! })
	}
	for (let star = 1; star < stars.count; star++) stars.years[star] = _period({ stars, star })
}

function outermostAround({ axis, eccentricity: e, share }: StabilityParams): number {
	if (share < 0.1 || share > 0.9 || e > 0.8) return 0
	return axis * (0.464 - 0.38 * share - 0.631 * e + 0.586 * share * e + 0.15 * e ** 2 - 0.198 * share * e ** 2)
}

function innermostAroundPair({ axis, eccentricity: e, share }: StabilityParams): number {
	if (share < 0.1 || share > 0.5 || e > 0.7) return Number.POSITIVE_INFINITY
	return axis * (1.6 + 5.1 * e - 2.22 * e ** 2 + 4.12 * share - 4.27 * e * share - 5.09 * share ** 2 + 4.61 * e ** 2 * share ** 2)
}

export const HIERARCHY = { pairMass, pairLuminosity, isClosePair, settle, outermostAround, innermostAroundPair }
