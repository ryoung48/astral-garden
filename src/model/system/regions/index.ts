import { ORBIT } from "@/model/orbit"
import { STAR } from "@/model/star"
import type { StarRef, Stars } from "@/model/star/types"
import { HIERARCHY } from "@/model/system/hierarchy"
import type { Bands, PerturberParams, Region, RegionRef, Regions } from "@/model/system/regions/types"

const BARYCENTER = -1
const FARTHEST = ORBIT.axisOf(ORBIT.MAX_NUMBER)
const TOUCHING_BANDS = 1.02

function _pack({ rows, paired }: { rows: Region[]; paired: boolean }): Regions {
	const open = rows.map((row) => ({ ...row, outermost: Math.min(row.outermost, FARTHEST) })).filter((row) => row.innermost < row.outermost)
	return {
		count: open.length,
		paired,
		center: Int8Array.from(open, (row) => row.center),
		host: Uint8Array.from(open, (row) => (row.center === BARYCENTER ? STAR.PRIMARY : row.center)),
		innermost: Float64Array.from(open, (row) => row.innermost),
		outermost: Float64Array.from(open, (row) => row.outermost),
		mass: Float64Array.from(open, (row) => row.mass),
		luminosity: Float64Array.from(open, (row) => row.luminosity),
		inclination: Float64Array.from(open, (row) => row.inclination),
	}
}

function _paired(stars: Stars): Region[] {
	const mass = stars.mass[0]! + stars.mass[1]!
	const close = { axis: stars.axis[1]!, eccentricity: stars.eccentricity[1]! }
	const reach = close.axis * (1 + close.eccentricity)
	const wide = { axis: stars.axis[2]!, eccentricity: stars.eccentricity[2]! }
	const ceiling = stars.count === 3 ? HIERARCHY.outermostAround({ ...wide, share: stars.mass[2]! / (mass + stars.mass[2]!) }) : Number.POSITIVE_INFINITY
	const rows = Array.from({ length: stars.count }, (_, star): Region => {
		const wider = star === 2
		const otherMass = wider ? mass : mass - stars.mass[star]!
		const limit = HIERARCHY.outermostAround({ ...(wider ? wide : close), share: otherMass / (stars.mass[star]! + otherMass) })
		return {
			center: star,
			innermost: stars.cleared[star]!,
			outermost: wider ? limit : Math.min(limit, ceiling - (reach * otherMass) / mass),
			mass: stars.mass[star]!,
			luminosity: stars.luminosity[star]!,
			inclination: stars.inclination[wider ? 2 : 1]!,
		}
	})
	const around = HIERARCHY.innermostAroundPair({ ...close, share: Math.min(stars.mass[0]!, stars.mass[1]!) / mass })
	rows.push({
		center: BARYCENTER,
		innermost: Math.max(around, (reach * stars.mass[1]!) / mass + stars.cleared[0]!, (reach * stars.mass[0]!) / mass + stars.cleared[1]!),
		outermost: ceiling,
		mass,
		luminosity: stars.luminosity[0]! + stars.luminosity[1]!,
		inclination: stars.inclination[1]!,
	})
	return rows
}

function _limit({ stars, star, other, gap, eccentricity }: PerturberParams): number {
	const pass = gap * (1 - eccentricity)
	return Math.min(pass, (pass * Math.cbrt(HIERARCHY.pairMass({ stars, star }) / (3 * HIERARCHY.pairMass({ stars, star: other })))) / 3)
}

function _ceiling({ stars, star }: StarRef): number {
	const parent = stars.parent[star]!
	const siblingsOf = parent === STAR.NO_PARENT ? star : parent
	let ceiling =
		parent === STAR.NO_PARENT
			? Number.POSITIVE_INFINITY
			: _limit({ stars, star, other: parent, gap: stars.axis[star]!, eccentricity: stars.eccentricity[star]! })
	for (let other = 1; other < stars.count; other++) {
		if (other === star || stars.parent[other] !== siblingsOf || stars.role[other] === STAR.EPISTELLAR) continue
		const gap = Math.abs(stars.axis[other]! - stars.axis[star]!)
		ceiling = Math.min(ceiling, _limit({ stars, star, other, gap, eccentricity: stars.eccentricity[other]! }))
	}
	return ceiling
}

function _separate(stars: Stars): Region[] {
	const rows: Region[] = []
	for (let star = 0; star < stars.count; star++) {
		if (stars.role[star] === STAR.EPISTELLAR) continue
		rows.push({
			center: star,
			innermost: stars.cleared[star]!,
			outermost: _ceiling({ stars, star }),
			mass: stars.mass[star]!,
			luminosity: HIERARCHY.pairLuminosity({ stars, star }),
			inclination: 0,
		})
	}
	return rows.sort((a, b) => stars.axis[a.center]! - stars.axis[b.center]!)
}

function of(stars: Stars): Regions {
	const paired = HIERARCHY.isClosePair(stars)
	return _pack({ rows: paired ? _paired(stars) : _separate(stars), paired })
}

function bands({ stars, star }: StarRef): Bands {
	const from: number[] = []
	const to: number[] = []
	const children = Uint8Array.from({ length: stars.count }, (_, other) => other).filter((other) => stars.parent[other] === star)
	const nearest = (other: number) => stars.axis[other]! * (1 - stars.eccentricity[other]!)
	for (const other of children.sort((a, b) => nearest(a) - nearest(b))) {
		const farthest = stars.axis[other]! * (1 + stars.eccentricity[other]!)
		const last = to.length - 1
		if (last >= 0 && nearest(other) <= to[last]! * TOUCHING_BANDS) to[last] = Math.max(to[last]!, farthest)
		else {
			from.push(nearest(other))
			to.push(farthest)
		}
	}
	return { from: Float64Array.from(from), to: Float64Array.from(to) }
}

function width({ regions, region }: RegionRef): number {
	return ORBIT.numberOf(regions.outermost[region]!) - ORBIT.numberOf(regions.innermost[region]!)
}

export const REGIONS = { BARYCENTER, FARTHEST, TOUCHING_BANDS, of, bands, width }
