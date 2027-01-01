import { PLANET } from "@/model/planet"
import { ENTITIES } from "@/model/system/entities"
import type { EntityRef } from "@/model/system/entities/types"
import { TOKENS } from "@/ui/components/tokens"
import type { ArrangeParams, FinishParams, Layout, LayoutParams, LightParams, ShownParams } from "@/ui/system/layout/types"

const STYLE = TOKENS.system
const EARTHS_PER_SUN = 109.2
const GOLDEN_DEGREES = 137.508
const CLEAR_DEGREES = 30
const RADIANS = Math.PI / 180

function _radius(ref: EntityRef): number {
	if (ENTITIES.isBelt(ref)) return STYLE.beltWidth / 2
	const { earthRadius, sizeGrowth, giantGrowth, leastRadius, mostRadius } = STYLE
	if (!ENTITIES.isStar(ref)) return Math.max(leastRadius.body, earthRadius * (ENTITIES.worldOf(ref).diameter / PLANET.EARTH_KM) ** sizeGrowth)
	const suns = ref.system.stars.diameter[ref.entity]!
	const sun = earthRadius * EARTHS_PER_SUN ** sizeGrowth
	return Math.min(mostRadius, Math.max(leastRadius.star, sun * suns ** (suns > 1 ? giantGrowth : sizeGrowth)))
}

function span(ref: EntityRef): number {
	return ENTITIES.ringsOf(ref)?.outer ?? 1
}

function shownRadius({ system, layout, entity, unit }: ShownParams): number {
	const ref = { system, entity }
	const least = ENTITIES.isStar(ref) ? STYLE.leastPx.star : ENTITIES.isMoon(ref) ? STYLE.leastPx.moon : STYLE.leastPx.planet
	return Math.max(layout.radius[entity]!, least * unit)
}

function _bearing({ preferred, taken }: { preferred: number; taken: number[] }): number {
	let best = preferred
	let widest = -1
	for (let step = 0; step < 32; step++) {
		const candidate = (preferred + step * GOLDEN_DEGREES) % 360
		let gap = 360
		for (const angle of taken) {
			const delta = Math.abs(candidate - angle) % 360
			gap = Math.min(gap, delta, 360 - delta, 2 * Math.abs(180 - delta))
		}
		if (gap >= CLEAR_DEGREES) return candidate
		if (gap > widest) {
			widest = gap
			best = candidate
		}
	}
	return best
}

function _arrange({ system, layout, entity, incoming, order }: ArrangeParams): number {
	const ref = { system, entity }
	order.push(entity)
	const inner = layout.radius[entity]! * layout.span[entity]!
	const gap = ENTITIES.isStar(ref) ? STYLE.orbitGap : STYLE.moonOrbitGap
	const first = order.length
	const taken = [incoming, incoming + 180]
	let bearing = incoming
	let cleared = inner
	let edge = inner
	let beltEdge = 0
	for (const child of ENTITIES.childrenOf(ref)) {
		const belt = ENTITIES.isBelt({ system, entity: child })
		if (!belt) {
			bearing = _bearing({ preferred: bearing + GOLDEN_DEGREES, taken })
			taken.push(bearing)
		}
		const start = order.length
		const reach = _arrange({ system, layout, entity: child, incoming: bearing, order })
		const own = ENTITIES.isStar({ system, entity: child }) ? reach : layout.radius[child]!
		let orbit = belt ? edge + gap + own : Math.max(inner + gap + reach, cleared + gap + own, beltEdge + gap + reach)
		const dx = Math.cos(bearing * RADIANS)
		const dy = Math.sin(bearing * RADIANS)
		for (let blocked = !belt; blocked; ) {
			blocked = false
			for (let i = first; i < start; i++) {
				const other = order[i]!
				if (ENTITIES.isBelt({ system, entity: other })) continue
				const clearance = reach + layout.radius[other]! * layout.span[other]! + gap
				if (Math.hypot(layout.x[other]! - dx * orbit, layout.y[other]! - dy * orbit) >= clearance - 1e-6) continue
				orbit = layout.x[other]! * dx + layout.y[other]! * dy + clearance + 0.01
				blocked = true
			}
		}
		layout.orbit[child] = orbit
		cleared = orbit + own
		edge = Math.max(edge, orbit + reach)
		if (belt) {
			beltEdge = cleared
			continue
		}
		for (let i = start; i < order.length; i++) {
			layout.x[order[i]!]! += dx * orbit
			layout.y[order[i]!]! += dy * orbit
		}
	}
	return edge
}

function _settleBelts({ system, layout }: FinishParams): void {
	for (let entity = 0; entity < layout.count; entity++) {
		const ref = { system, entity }
		if (!ENTITIES.isBelt(ref)) continue
		const host = ENTITIES.hostOf(ref)
		layout.x[entity] = layout.x[host]!
		layout.y[entity] = layout.y[host]!
	}
}

function _placeTrojans({ system, layout }: FinishParams): void {
	for (let host = 0; host < layout.count; host++) {
		const star = ENTITIES.hostOf({ system, entity: host })
		const reached = new Map<number, number>()
		for (const trojan of ENTITIES.trojansOf({ system, entity: host })) {
			const side = system.bodies.trojanAngle[ENTITIES.bodyOf({ system, entity: trojan })]!
			const orbit = layout.orbit[host]!
			const extra = reached.get(side) ?? 0
			const angle = Math.atan2(layout.y[host]! - layout.y[star]!, layout.x[host]! - layout.x[star]!) - side * RADIANS - Math.sign(side) * extra
			layout.orbit[trojan] = orbit
			layout.x[trojan] = layout.x[star]! + Math.cos(angle) * orbit
			layout.y[trojan] = layout.y[star]! + Math.sin(angle) * orbit
			reached.set(side, extra + (2 * layout.radius[trojan]! + STYLE.orbitGap) / orbit)
		}
	}
}

function _bound({ system, layout }: FinishParams): void {
	const { bounds } = layout
	for (let entity = 0; entity < layout.count; entity++) {
		const ref = { system, entity }
		const ring = !ENTITIES.isStar(ref)
		const center = ring ? ENTITIES.hostOf(ref) : entity
		const reach = layout.radius[entity]! * layout.span[entity]! + (ring ? layout.orbit[entity]! : 0)
		bounds.left = Math.min(bounds.left, layout.x[center]! - reach)
		bounds.right = Math.max(bounds.right, layout.x[center]! + reach)
		bounds.top = Math.min(bounds.top, layout.y[center]! - reach)
		bounds.bottom = Math.max(bounds.bottom, layout.y[center]! + reach)
	}
}

function build({ system, index }: LayoutParams): Layout {
	const count = ENTITIES.count(system)
	const layout: Layout = {
		count,
		x: new Float64Array(count),
		y: new Float64Array(count),
		radius: Float64Array.from({ length: count }, (_, entity) => _radius({ system, entity })),
		span: Float64Array.from({ length: count }, (_, entity) => span({ system, entity })),
		orbit: new Float64Array(count),
		bounds: { left: 0, right: 0, top: 0, bottom: 0 },
	}
	_arrange({ system, layout, entity: 0, incoming: (index * GOLDEN_DEGREES) % 360, order: [] })
	_settleBelts({ system, layout })
	_placeTrojans({ system, layout })
	_bound({ system, layout })
	return layout
}

function lightAngle({ system, layout, entity }: LightParams): number {
	let star = entity
	while (!ENTITIES.isStar({ system, entity: star })) star = ENTITIES.hostOf({ system, entity: star })
	return Math.atan2(layout.y[star]! - layout.y[entity]!, layout.x[star]! - layout.x[entity]!)
}

export const LAYOUT = { build, lightAngle, span, shownRadius }
