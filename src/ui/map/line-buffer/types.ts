import type { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js"

export type LineBufferParams = { capacity: number; opacity: number; width: number }

export type Segment = { index: number; positions: Float32Array; from: number; to: number; color: { r: number; g: number; b: number } }

export type LineBuffer = {
	lines: LineSegments2
	set: (segment: Segment) => void
	commit: (range: { first: number; count: number }) => void
}
