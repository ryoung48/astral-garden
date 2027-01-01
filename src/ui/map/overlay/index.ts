import * as THREE from "three"
import { CLAIM } from "@/model/claim"
import type { Snapshot } from "@/model/world/types"
import { NATION_COLOR } from "@/ui/components/nation-color"
import { TOKENS } from "@/ui/components/tokens"
import { LINE_BUFFER } from "@/ui/map/line-buffer"
import type { Overlay, OverlayParams } from "@/ui/map/overlay/types"
import { TERRITORY } from "@/ui/map/territory"

const STYLE = TOKENS.map

const RING_VERTEX_SHADER = /* glsl */ `
	uniform float uSize;
	attribute vec3 aColor;
	attribute float aShare;
	attribute float aPhase;
	varying vec3 vColor;
	varying float vShare;
	varying float vPhase;
	void main() {
		vColor = aColor;
		vShare = aShare;
		vPhase = aPhase;
		gl_PointSize = uSize;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
	}
`

const RING_FRAGMENT_SHADER = /* glsl */ `
	uniform float uTrack;
	uniform float uAlpha;
	varying vec3 vColor;
	varying float vShare;
	varying float vPhase;
	void main() {
		vec2 at = gl_PointCoord - 0.5;
		float dist = length(at) * 2.0;
		float inner = vPhase < 0.5 ? 0.82 : 0.62;
		if (dist < inner || dist > 0.98) discard;
		float turn = fract(atan(at.x, -at.y) / 6.2831853 + 1.0);
		gl_FragColor = vec4(vColor, (turn <= vShare ? 1.0 : uTrack) * uAlpha);
	}
`

function create({ scene, galaxy, onChange }: OverlayParams): Overlay {
	const { positions, homes } = galaxy
	const palette = Array.from(homes, (_, nation) => new THREE.Color().setStyle(NATION_COLOR.css(nation)))
	const shown = palette.map((color) => color.getRGB(new THREE.Color(), THREE.SRGBColorSpace))
	const claims = LINE_BUFFER.create({ capacity: homes.length, opacity: STYLE.claimLaneOpacity, width: STYLE.laneWidthPx })
	claims.lines.renderOrder = 1

	const ringGeometry = new THREE.BufferGeometry()
	const attribute = (name: string, size: number) => {
		const created = new THREE.BufferAttribute(new Float32Array(homes.length * size), size)
		ringGeometry.setAttribute(name, created)
		return created
	}
	const ringPosition = attribute("position", 3)
	const ringColor = attribute("aColor", 3)
	const ringShare = attribute("aShare", 1)
	const ringPhase = attribute("aPhase", 1)
	const ringMaterial = new THREE.ShaderMaterial({
		uniforms: { uSize: { value: STYLE.ringPx }, uTrack: { value: STYLE.ringTrackOpacity }, uAlpha: { value: 1 } },
		vertexShader: RING_VERTEX_SHADER,
		fragmentShader: RING_FRAGMENT_SHADER,
		transparent: true,
		depthWrite: false,
	})
	const rings = new THREE.Points(ringGeometry, ringMaterial)
	rings.renderOrder = 3
	rings.frustumCulled = false
	ringGeometry.setDrawRange(0, 0)
	scene.add(claims.lines, rings)

	let cursor = 0
	const territory = TERRITORY.create({ scene, galaxy, palette: shown })

	function paint({ owner, log, logged }: Snapshot): void {
		if (cursor === logged) return
		for (; cursor < logged; cursor++) territory.set(log[cursor]!, owner[log[cursor]!]!)
		territory.commit()
	}

	function progress({ day, bodies, target, source, began }: Snapshot): void {
		let count = 0
		for (let nation = 0; nation < target.length; nation++) {
			const system = target[nation]!
			if (system === CLAIM.NONE) continue
			const { phase, share } = CLAIM.progress({ elapsed: day - began[nation]!, bodies: bodies[system]! })
			const { r, g, b } = shown[nation]!
			ringPosition.setXYZ(count, positions[2 * system]!, positions[2 * system + 1]!, 0)
			ringColor.setXYZ(count, r, g, b)
			ringShare.setX(count, share)
			ringPhase.setX(count, phase)
			claims.set({ index: count, positions, from: source[nation]!, to: system, color: palette[nation]! })
			count++
		}
		ringGeometry.setDrawRange(0, count)
		for (const changed of [ringPosition, ringColor, ringShare, ringPhase]) changed.needsUpdate = true
		claims.commit({ first: 0, count })
	}

	return {
		update(snapshot) {
			paint(snapshot)
			progress(snapshot)
			onChange()
		},
		resize({ width, height }) {
			claims.lines.material.resolution.set(width, height)
		},
		spacing: territory.spacing,
		scale({ ringPx, detail, borderHalfWidthPx, territoryOpacity }) {
			ringMaterial.uniforms.uSize!.value = ringPx
			ringMaterial.uniforms.uAlpha!.value = detail
			claims.lines.material.opacity = STYLE.claimLaneOpacity * detail
			for (const object of [claims.lines, rings]) object.visible = detail > 0
			const borderOpacity = THREE.MathUtils.lerp(STYLE.detail.coarseBorderOpacity, STYLE.territory.borderOpacity, detail)
			territory.style({ borderHalfWidthPx, borderOpacity, opacity: territoryOpacity })
		},
		compile: territory.compile,
		prepare: territory.prepare,
		dispose() {
			territory.dispose()
			for (const object of [claims.lines, rings]) {
				object.geometry.dispose()
				object.material.dispose()
			}
		},
	}
}

export const OVERLAY = { create }
