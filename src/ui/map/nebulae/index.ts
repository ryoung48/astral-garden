import * as THREE from "three"
import { TOKENS } from "@/ui/components/tokens"
import type { NebulaLayer, NebulaParams } from "@/ui/map/nebulae/types"

const STYLE = TOKENS.map.nebula
const RADIUS = 30

const VERTEX_SHADER = /* glsl */ `
	uniform float uRadius;
	attribute vec2 aCenter;
	varying vec2 vAt;
	void main() {
		vAt = position.xy;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(aCenter + position.xy * uRadius, -10.0, 1.0);
	}
`

const FRAGMENT_SHADER = /* glsl */ `
	uniform vec3 uColor;
	uniform float uOpacity;
	varying vec2 vAt;
	void main() {
		float dist = length(vAt);
		if (dist >= 1.0) discard;
		gl_FragColor = vec4(uColor, uOpacity * (1.0 - smoothstep(0.0, 1.0, dist)));
	}
`

function create({ centers }: NebulaParams): NebulaLayer {
	const geometry = new THREE.InstancedBufferGeometry()
	geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
	geometry.setAttribute("aCenter", new THREE.InstancedBufferAttribute(centers, 2))
	geometry.instanceCount = centers.length / 2
	const material = new THREE.ShaderMaterial({
		uniforms: { uColor: { value: new THREE.Color(STYLE.color) }, uOpacity: { value: STYLE.opacity }, uRadius: { value: RADIUS } },
		vertexShader: VERTEX_SHADER,
		fragmentShader: FRAGMENT_SHADER,
		transparent: true,
		depthWrite: false,
	})
	const mesh = new THREE.Mesh(geometry, material)
	mesh.frustumCulled = false
	return {
		mesh,
		dispose() {
			geometry.dispose()
			material.dispose()
		},
	}
}

export const NEBULAE = { create }
