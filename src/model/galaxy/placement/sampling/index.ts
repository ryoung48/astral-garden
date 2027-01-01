import { BOUNDS } from "@/model/galaxy/bounds"
import type { PolarParams, SampleParams, Sampler } from "@/model/galaxy/placement/sampling/types"
import type { PlacementParams } from "@/model/galaxy/placement/types"
import { SHAPES } from "@/model/galaxy/shapes"
import { SIZES } from "@/model/galaxy/sizes"

const RADIAL_FALLOFF_EXPONENT = 0.6
const RING_STAR_FRACTION_WITH_ARMS = 0.3
const RIM_LINK_SHARE = 0.8
const CORE_RIM_STAR_FRACTION = 0.08
const STRAY_STAR_FRACTION = 0.08

function _polar({ out, r, theta }: PolarParams): void {
	out[0] = r * Math.cos(theta)
	out[1] = r * Math.sin(theta)
}

function _sampleElliptical({ size, rng, out }: SampleParams): void {
	const r = SIZES.RADIUS[size]! * rng.random() ** RADIAL_FALLOFF_EXPONENT
	_polar({ out, r, theta: rng.random() * 2 * Math.PI })
}

function _sampleRim({ shape, size, rng, out }: SampleParams): void {
	const r = BOUNDS.coreRadius({ shape, size }) + SIZES.MAX_LANE_LENGTH * RIM_LINK_SHARE * rng.random()
	_polar({ out, r, theta: rng.random() * 2 * Math.PI })
}

function _sampleBandRadius({ shape, size, rng }: PlacementParams): number {
	return rng.uniform({ min: BOUNDS.ringInner({ shape, size }), max: BOUNDS.outerRadius({ shape, size }) })
}

function _sampleArm({ shape, size, rng, out }: SampleParams): void {
	const radius = SIZES.RADIUS[size]!
	const r = SHAPES.RING_WIDTH[shape]! > 0 ? _sampleBandRadius({ shape, size, rng }) : radius * rng.random() ** RADIAL_FALLOFF_EXPONENT
	const arm = rng.randint({ min: 0, max: SHAPES.ARM_COUNT[shape]! - 1 })
	const width = SHAPES.ARM_WIDTH[shape]!
	const theta = SHAPES.armAngle({ shape, arm, share: r / radius, jitter: rng.uniform({ min: -width / 2, max: width / 2 }) })
	const fuzz = SHAPES.ARM_FUZZ[shape]! * SIZES.BLUR_SCALE[size]!
	const radial = rng.uniform({ min: 0, max: fuzz })
	const tangential = rng.uniform({ min: 0, max: fuzz })
	const cos = Math.cos(theta)
	const sin = Math.sin(theta)
	out[0] = (r + radial) * cos - tangential * sin
	out[1] = (r + radial) * sin + tangential * cos
}

function _sampleRing({ shape, size, rng, out }: SampleParams): void {
	const r = _sampleBandRadius({ shape, size, rng })
	_polar({ out, r, theta: rng.random() * 2 * Math.PI })
}

function _samplerFor({ shape, size, rng }: PlacementParams): Sampler {
	const arms = SHAPES.ARM_COUNT[shape]! > 0
	const ring = SHAPES.RING_WIDTH[shape]! > 0
	if (arms && !ring && BOUNDS.coreRadius({ shape, size }) > 0) {
		const draw = rng.random()
		if (draw < CORE_RIM_STAR_FRACTION) return _sampleRim
		if (draw < CORE_RIM_STAR_FRACTION + STRAY_STAR_FRACTION) return _sampleElliptical
	}
	if (arms) return ring && rng.random() < RING_STAR_FRACTION_WITH_ARMS ? _sampleRing : _sampleArm
	return ring ? _sampleRing : _sampleElliptical
}

function sample(params: SampleParams): void {
	_samplerFor(params)(params)
}

export const SAMPLING = { sample }
