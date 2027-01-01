import * as THREE from "three"
import { SYSTEM_STARS } from "@/model/system/stars"
import { RANDOM } from "@/shared/random"
import { STAR_LOOK } from "@/ui/art/star-look"
import { TOKENS } from "@/ui/components/tokens"
import { WORKER } from "@/ui/workers/client"
import type { Scenery, SceneryParams, StarCloud } from "@/ui/workers/scenery/types"

const STYLE = TOKENS.map.stars
const STAR_SCALE = [1, 0.72, 0.56, 0.5, 0.5, 0.5, 0.5, 0.5]
const CLUSTER_SHARE = [0, 0, 0.8, 0.75, 0.85, 0.95, 1.05, 1.15, 1.25]
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const SYSTEMS_PER_NEBULA = 100
const MIN_DISTANCE = 200
const ATTEMPTS_PER_NEBULA = 40

function _cloud(capacity: number): StarCloud {
	return {
		positions: new Float32Array(capacity * 3),
		colors: new Float32Array(capacity * 3),
		offsets: new Float32Array(capacity * 2),
		scales: new Float32Array(capacity),
	}
}

function _trim({ positions, colors, offsets, scales }: StarCloud, count: number): StarCloud {
	return { positions: positions.slice(0, count * 3), colors: colors.slice(0, count * 3), offsets: offsets.slice(0, count * 2), scales: scales.slice(0, count) }
}

function _stars({ seed, positions, homes }: SceneryParams) {
	const systemCount = positions.length / 2
	const capitals = new Set(homes)
	const capacity = systemCount * SYSTEM_STARS.MAX_STARS
	const colorOf = Object.fromEntries(Object.entries(STYLE.colors).map(([look, hex]) => [look, new THREE.Color(hex)]))
	const rim = new THREE.Color(STYLE.blackHoleRim)
	const lit = _cloud(capacity)
	const holes = _cloud(capacity)
	let litCount = 0
	let holeCount = 0
	const rogue = new THREE.Color(STYLE.rogue.color)
	for (let system = 0; system < systemCount; system++) {
		const stars = SYSTEM_STARS.roll({ seed, system, capital: capitals.has(system) })
		if (stars.count === 0) {
			const at = litCount++
			lit.positions.set([positions[2 * system]!, positions[2 * system + 1]!, 0], at * 3)
			lit.colors.set([rogue.r, rogue.g, rogue.b], at * 3)
			lit.scales[at] = STYLE.rogue.scale
		}
		for (let star = 0; star < stars.count; star++) {
			const look = STAR_LOOK.of({ stars, star })
			const hole = look === "blackHole"
			const into = hole ? holes : lit
			const at = hole ? holeCount++ : litCount++
			const color = hole ? rim : colorOf[look]!
			const angle = (star / stars.count) * Math.PI * 2 + system * GOLDEN_ANGLE
			const share = CLUSTER_SHARE[stars.count]!
			into.positions.set([positions[2 * system]!, positions[2 * system + 1]!, 0], at * 3)
			into.colors.set([color.r, color.g, color.b], at * 3)
			into.offsets.set([share * Math.cos(angle), share * Math.sin(angle)], at * 2)
			into.scales[at] = hole ? STYLE.blackHoleScale : STAR_SCALE[star]!
		}
	}
	return { stars: _trim(lit, litCount), holes: _trim(holes, holeCount) }
}

function _centers({ positions }: SceneryParams): Float32Array {
	const systemCount = positions.length / 2
	const { random } = RANDOM.create(RANDOM.seedToNumber("nebulae"))
	const wanted = Math.max(1, Math.round(systemCount / SYSTEMS_PER_NEBULA))
	const centers = new Float32Array(wanted * 2)
	let count = 0
	for (let attempt = 0; attempt < wanted * ATTEMPTS_PER_NEBULA && count < wanted; attempt++) {
		const system = Math.floor(random() * systemCount)
		const x = positions[2 * system]!
		const y = positions[2 * system + 1]!
		let clear = true
		for (let i = 0; i < count && clear; i++) clear = (centers[2 * i]! - x) ** 2 + (centers[2 * i + 1]! - y) ** 2 >= MIN_DISTANCE ** 2
		if (!clear) continue
		centers[2 * count] = x
		centers[2 * count + 1] = y
		count++
	}
	return centers.slice(0, count * 2)
}

function build(params: SceneryParams): Scenery {
	return { ..._stars(params), nebulae: _centers(params) }
}

WORKER.serve({
	scope: self as unknown as Worker,
	run: build,
	transfer: ({ stars, holes, nebulae }) => [...Object.values(stars), ...Object.values(holes), nebulae].map((array) => array.buffer as ArrayBuffer),
})
