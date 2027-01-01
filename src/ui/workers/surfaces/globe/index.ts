import { TOKENS } from "@/ui/components/tokens"
import type { GlobeParams, SurfaceParams, Vector } from "@/ui/workers/surfaces/types"

const { star: starLight } = TOKENS.system.surface

function unit([x, y, z]: Vector): Vector {
	const length = Math.hypot(x, y, z)
	return [x / length, y / length, z / length]
}

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

function star({ light }: Pick<SurfaceParams, "light">): Vector {
	return unit([Math.cos(light) * starLight.across, Math.sin(light) * starLight.across, starLight.toward])
}

function pole({ locked, star, lean, nod }: Omit<GlobeParams, "spin">): Vector {
	const free = unit([Math.sin(lean), -Math.cos(lean), nod])
	if (!locked) return free
	const along = dot(free, star)
	return unit([free[0] - star[0] * along, free[1] - star[1] * along, free[2] - star[2] * along])
}

function axes({ spin, ...turn }: GlobeParams): Float32Array {
	const up = pole(turn)
	let prime = turn.star
	if (!turn.locked) {
		const side = unit(cross(up, [0, 0, 1]))
		const front = cross(side, up)
		prime = side.map((part, axis) => part * Math.cos(spin) + front[axis]! * Math.sin(spin)) as Vector
	}
	const east = cross(up, prime)
	return Float32Array.from([0, 1, 2].flatMap((axis) => [prime[axis]!, up[axis]!, east[axis]!]))
}

export const GLOBE = { unit, dot, cross, star, pole, axes }
