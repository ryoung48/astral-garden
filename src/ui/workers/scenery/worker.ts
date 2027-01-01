import * as THREE from "three"
import { RANDOM } from "@/shared/random"
import { TOKENS } from "@/ui/components/tokens"
import { WORKER } from "@/ui/workers/client"
import type { Scenery, SceneryParams, StarCloud } from "@/ui/workers/scenery/types"

const STYLE = TOKENS.map.stars
const BODY_SCALE = [1, 0.72, 0.56]
const CLUSTER_SHARE = [0, 0, 0.8, 0.75]
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))
const MOST_BODIES = 3
const SYSTEMS_PER_NEBULA = 100
const MIN_DISTANCE = 200
const ATTEMPTS_PER_NEBULA = 40

type Body = keyof typeof STYLE.colors | "blackHole"

const POOLS: { odds: number; classes: { weight: number; bodies: Body[] }[] }[] = [
	{
		odds: 72,
		classes: [
			{ weight: 10, bodies: ["a"] },
			{ weight: 10, bodies: ["b"] },
			{ weight: 15, bodies: ["f"] },
			{ weight: 30, bodies: ["g"] },
			{ weight: 20, bodies: ["k"] },
			{ weight: 20, bodies: ["m"] },
			{ weight: 20, bodies: ["redGiant"] },
		],
	},
	{
		odds: 10,
		classes: [
			{ weight: 1, bodies: ["a", "pulsar"] },
			{ weight: 1, bodies: ["a", "brownDwarf"] },
			{ weight: 1, bodies: ["b", "neutronStar"] },
			{ weight: 1, bodies: ["redGiant", "b"] },
			{ weight: 1, bodies: ["redGiant", "f"] },
			{ weight: 1, bodies: ["b", "b"] },
			{ weight: 1, bodies: ["m", "g"] },
			{ weight: 1, bodies: ["k", "f"] },
			{ weight: 1, bodies: ["g", "f"] },
			{ weight: 1, bodies: ["a", "f"] },
		],
	},
	{
		odds: 6,
		classes: [
			{ weight: 1, bodies: ["g", "m", "k"] },
			{ weight: 1, bodies: ["b", "a", "f"] },
			{ weight: 1, bodies: ["k", "f", "g"] },
			{ weight: 1, bodies: ["b", "k", "brownDwarf"] },
		],
	},
	{
		odds: 2,
		classes: [{ weight: 1, bodies: ["blackHole"] }],
	},
	{
		odds: 2,
		classes: [{ weight: 1, bodies: ["neutronStar"] }],
	},
	{
		odds: 2,
		classes: [{ weight: 1, bodies: ["pulsar"] }],
	},
]

const CLASSES = POOLS.flatMap(({ odds, classes }) => {
	const total = classes.reduce((sum, row) => sum + row.weight, 0)
	return classes.map(({ weight, bodies }) => ({ weight: (odds * weight) / total, bodies }))
})

function _pick(roll: number) {
	let left = roll
	for (const row of CLASSES) {
		left -= row.weight
		if (left < 0) return row
	}
	return CLASSES[0]!
}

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

function _stars({ positions }: SceneryParams) {
	const systemCount = positions.length / 2
	const { random } = RANDOM.create(RANDOM.seedToNumber("star-classes"))
	const total = CLASSES.reduce((sum, row) => sum + row.weight, 0)
	const colorOf = Object.fromEntries(Object.entries(STYLE.colors).map(([body, hex]) => [body, new THREE.Color(hex)]))
	const rim = new THREE.Color(STYLE.blackHoleRim)
	const stars = _cloud(systemCount * MOST_BODIES)
	const holes = _cloud(systemCount * MOST_BODIES)
	let starCount = 0
	let holeCount = 0
	for (let system = 0; system < systemCount; system++) {
		const { bodies } = _pick(random() * total)
		for (const [index, body] of bodies.entries()) {
			const hole = body === "blackHole"
			const into = hole ? holes : stars
			const at = hole ? holeCount++ : starCount++
			const color = hole ? rim : colorOf[body]!
			const angle = (index / bodies.length) * Math.PI * 2 + system * GOLDEN_ANGLE
			const share = CLUSTER_SHARE[bodies.length]!
			into.positions.set([positions[2 * system]!, positions[2 * system + 1]!, 0], at * 3)
			into.colors.set([color.r, color.g, color.b], at * 3)
			into.offsets.set([share * Math.cos(angle), share * Math.sin(angle)], at * 2)
			into.scales[at] = hole ? STYLE.blackHoleScale : BODY_SCALE[index]!
		}
	}
	return { stars: _trim(stars, starCount), holes: _trim(holes, holeCount) }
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
