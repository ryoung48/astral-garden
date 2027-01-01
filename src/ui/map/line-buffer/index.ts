import * as THREE from "three"
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js"
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js"
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js"
import type { LineBuffer, LineBufferParams } from "@/ui/map/line-buffer/types"

const FLOATS = 6

function create({ capacity, opacity, width }: LineBufferParams): LineBuffer {
	const points = new Float32Array(capacity * FLOATS)
	const colors = new Float32Array(capacity * FLOATS)
	const geometry = new LineSegmentsGeometry()
	geometry.setPositions(points)
	geometry.setColors(colors)
	geometry.instanceCount = 0
	const material = new LineMaterial({ vertexColors: true, linewidth: width, transparent: true, opacity, depthWrite: false })
	const lines = new LineSegments2(geometry, material)
	lines.visible = false
	lines.frustumCulled = false
	const buffers = ["instanceStart", "instanceColorStart"].map((name) => (geometry.getAttribute(name) as THREE.InterleavedBufferAttribute).data)
	for (const buffer of buffers) buffer.setUsage(THREE.DynamicDrawUsage)

	return {
		lines,
		set({ index, positions, from, to, color }) {
			const at = index * FLOATS
			points.set([positions[2 * from]!, positions[2 * from + 1]!, 0, positions[2 * to]!, positions[2 * to + 1]!, 0], at)
			colors.set([color.r, color.g, color.b, color.r, color.g, color.b], at)
		},
		commit({ first, count }) {
			geometry.instanceCount = first + count
			lines.visible = first + count > 0
			if (count === 0) return
			for (const buffer of buffers) {
				buffer.addUpdateRange(first * FLOATS, count * FLOATS)
				buffer.needsUpdate = true
			}
		},
	}
}

export const LINE_BUFFER = { create }
