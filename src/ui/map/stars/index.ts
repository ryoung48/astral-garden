import * as THREE from "three"
import type { CloudParams, StarLayer, StarParams } from "@/ui/map/stars/types"

const VERTEX_SHADER = /* glsl */ `
	uniform float uSize;
	uniform float uSpread;
	attribute vec3 aColor;
	attribute vec2 aOffset;
	attribute float aScale;
	varying vec3 vColor;
	varying float vSize;
	void main() {
		vColor = aColor;
		vSize = uSize * aScale;
		gl_PointSize = vSize;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy + aOffset * uSpread, 0.0, 1.0);
	}
`

const STAR_FRAGMENT_SHADER = /* glsl */ `
	uniform float uOpacity;
	varying vec3 vColor;
	varying float vSize;
	void main() {
		float dist = length(2.0 * gl_PointCoord - 1.0);
		if (dist >= 1.0) discard;
		float core = 1.0 - smoothstep(0.06, max(0.2, 1.4 / vSize), dist);
		float halo = pow(1.0 - dist, 2.2);
		vec3 rgb = mix(vColor, vec3(1.0), 0.6) * core + vColor * halo * (1.0 - core);
		gl_FragColor = vec4(rgb, core * 0.85) * uOpacity;
	}
`

const BLACK_HOLE_FRAGMENT_SHADER = /* glsl */ `
	uniform float uOpacity;
	varying vec3 vColor;
	void main() {
		float radius = length(2.0 * gl_PointCoord - 1.0);
		if (radius >= 1.0) discard;
		gl_FragColor = vec4(radius < 0.9 ? vec3(0.0) : vColor, 1.0) * uOpacity;
	}
`

function _cloud({ positions, colors, offsets, scales, fragmentShader }: CloudParams & { fragmentShader: string }) {
	const geometry = new THREE.BufferGeometry()
	geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
	geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3))
	geometry.setAttribute("aOffset", new THREE.BufferAttribute(offsets, 2))
	geometry.setAttribute("aScale", new THREE.BufferAttribute(scales, 1))
	const material = new THREE.ShaderMaterial({
		uniforms: { uSize: { value: 0 }, uSpread: { value: 0 }, uOpacity: { value: 1 } },
		vertexShader: VERTEX_SHADER,
		fragmentShader,
		transparent: true,
		depthWrite: false,
		blending: THREE.CustomBlending,
		blendSrc: THREE.OneFactor,
		blendDst: THREE.OneMinusSrcAlphaFactor,
	})
	const points = new THREE.Points(geometry, material)
	points.renderOrder = 2
	points.frustumCulled = false
	return points
}

function create({ stars, holes }: StarParams): StarLayer {
	const meshes = [_cloud({ ...stars, fragmentShader: STAR_FRAGMENT_SHADER }), _cloud({ ...holes, fragmentShader: BLACK_HOLE_FRAGMENT_SHADER })]
	const materials = meshes.map((mesh) => mesh.material as THREE.ShaderMaterial)

	return {
		meshes,
		style({ sizePx, spreadWorld, opacity }) {
			for (const material of materials) {
				material.uniforms.uSize!.value = sizePx
				material.uniforms.uSpread!.value = spreadWorld
				material.uniforms.uOpacity!.value = opacity
			}
		},
		dispose() {
			for (const mesh of meshes) mesh.geometry.dispose()
			for (const material of materials) material.dispose()
		},
	}
}

export const STARS = { create }
