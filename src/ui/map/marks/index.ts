import * as THREE from "three"
import { TOKENS } from "@/ui/components/tokens"
import type { MarkLayer, MarkParams } from "@/ui/map/marks/types"

const VERTEX_SHADER = /* glsl */ `
	uniform float uSize;
	void main() {
		gl_PointSize = uSize;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	}
`

const FRAGMENT_SHADER = /* glsl */ `
	uniform vec3 uColor;
	uniform float uSize;
	uniform float uStroke;
	void main() {
		float inward = (0.5 - length(gl_PointCoord - 0.5)) * uSize;
		float ring = smoothstep(0.0, 1.0, inward) * (1.0 - smoothstep(uStroke, uStroke + 1.0, inward));
		float fill = smoothstep(0.0, 1.0, inward) * ${TOKENS.map.mark.fill.toFixed(2)};
		float alpha = max(ring, fill);
		if (alpha <= 0.0) discard;
		gl_FragColor = vec4(uColor, alpha);
	}
`

function create({ scene, positions }: MarkParams): MarkLayer {
	const geometry = new THREE.BufferGeometry()
	const places = new THREE.BufferAttribute(new Float32Array((positions.length / 2) * 3), 3)
	geometry.setAttribute("position", places)
	geometry.setDrawRange(0, 0)
	const color = new THREE.Color().setStyle(TOKENS.map.mark.color).getRGB(new THREE.Color(), THREE.SRGBColorSpace)
	const material = new THREE.ShaderMaterial({
		uniforms: { uSize: { value: 0 }, uStroke: { value: 1 }, uColor: { value: color } },
		vertexShader: VERTEX_SHADER,
		fragmentShader: FRAGMENT_SHADER,
		transparent: true,
		depthWrite: false,
	})
	const points = new THREE.Points(geometry, material)
	points.renderOrder = 4
	points.frustumCulled = false
	scene.add(points)
	return {
		set(systems) {
			const count = systems?.length ?? 0
			for (let at = 0; at < count; at++) places.setXY(at, positions[2 * systems![at]!]!, positions[2 * systems![at]! + 1]!)
			places.needsUpdate = true
			geometry.setDrawRange(0, count)
		},
		style({ sizePx, strokePx }) {
			material.uniforms.uSize!.value = sizePx
			material.uniforms.uStroke!.value = strokePx
		},
		dispose() {
			geometry.dispose()
			material.dispose()
		},
	}
}

export const MARKS = { create }
