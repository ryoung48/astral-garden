import * as THREE from "three"
import { CLAIM } from "@/model/claim"
import type { Galaxy } from "@/model/galaxy/types"
import { TOKENS } from "@/ui/components/tokens"
import type { TerritoryLayer, TerritoryParams } from "@/ui/map/territory/types"

const STYLE = TOKENS.map.territory
const TABLE_WIDTH = 1024
const DISK_SHARE = 1.2

const REGION_VERTEX_SHADER = /* glsl */ `
	uniform float uReach;
	attribute vec2 aSite;
	varying vec2 vOffset;
	flat varying int vSystem;
	void main() {
		vOffset = position.xy * uReach;
		vSystem = gl_InstanceID;
		gl_Position = projectionMatrix * modelViewMatrix * vec4(aSite + vOffset, 0.0, 1.0);
	}
`

const REGION_FRAGMENT_SHADER = /* glsl */ `
	uniform float uReach;
	varying vec2 vOffset;
	flat varying int vSystem;
	void main() {
		float share = length(vOffset) / uReach;
		if (share > 1.0) discard;
		gl_FragDepth = share;
		int id = vSystem + 1;
		gl_FragColor = vec4(float(id & 255), float((id >> 8) & 255), float((id >> 16) & 255), 255.0) / 255.0;
	}
`

const PAINT_VERTEX_SHADER = /* glsl */ `
	void main() {
		gl_Position = vec4(position.xy, 0.0, 1.0);
	}
`

const PAINT_FRAGMENT_SHADER = /* glsl */ `
	uniform sampler2D uRegions;
	uniform sampler2D uSites;
	uniform highp isampler2D uOwner;
	uniform sampler2D uPalette;
	uniform vec4 uFrame;
	uniform vec2 uSize;
	uniform float uOpacity;
	uniform float uBorderOpacity;
	uniform float uBorderPx;
	uniform float uFadeStart;
	uniform float uFadeEnd;
	uniform vec2 uDisk;
	uniform vec3 uUnclaimed;
	ivec2 cell(int index) {
		return ivec2(index % ${TABLE_WIDTH}, index / ${TABLE_WIDTH});
	}
	int systemAt(vec2 pixel) {
		vec3 bytes = texelFetch(uRegions, ivec2(clamp(pixel, vec2(0.0), uSize - 1.0)), 0).rgb * 255.0;
		return int(bytes.r + 0.5) + (int(bytes.g + 0.5) << 8) + (int(bytes.b + 0.5) << 16) - 1;
	}
	int ownerOf(int system) {
		return texelFetch(uOwner, cell(system), 0).r;
	}
	void main() {
		int system = systemAt(gl_FragCoord.xy);
		if (system < 0) discard;
		int nation = ownerOf(system);
		bool border = false;
		for (int step = 0; step < 8 && !border && nation >= 0; step++) {
			float angle = float(step) * 0.7853982;
			int other = systemAt(gl_FragCoord.xy + vec2(cos(angle), sin(angle)) * uBorderPx);
			border = other >= 0 && other != system && ownerOf(other) != nation;
		}
		vec2 world = mix(uFrame.xy, uFrame.zw, gl_FragCoord.xy / uSize);
		float fade = 1.0 - smoothstep(uFadeStart, uFadeEnd, distance(world, texelFetch(uSites, cell(system), 0).xy));
		float reach = length(world);
		fade *= smoothstep(uDisk.x * 0.82, uDisk.x * 1.27, reach) * (1.0 - smoothstep(uDisk.y * 0.86, uDisk.y * 1.05, reach));
		vec3 color = nation < 0 ? uUnclaimed : texelFetch(uPalette, cell(nation), 0).rgb;
		gl_FragColor = vec4(color, fade * (border ? uBorderOpacity : uOpacity));
	}
`

function _rows(count: number): number {
	return TABLE_WIDTH * Math.ceil(count / TABLE_WIDTH)
}

function _table({ data, format, type }: { data: Int16Array | Uint8Array | Float32Array; format: THREE.PixelFormat; type: THREE.TextureDataType }) {
	const channels = format === THREE.RGBAFormat ? 4 : format === THREE.RGFormat ? 2 : 1
	const texture = new THREE.DataTexture(data, TABLE_WIDTH, data.length / TABLE_WIDTH / channels, format, type)
	texture.needsUpdate = true
	return texture
}

function _spacing({ positions, laneAdjOffset, laneAdjList, systemCount }: Galaxy): number {
	const nearest = new Float32Array(systemCount).fill(Number.POSITIVE_INFINITY)
	for (let system = 0; system < systemCount; system++) {
		for (let i = laneAdjOffset[system]!; i < laneAdjOffset[system + 1]!; i++) {
			const other = laneAdjList[i]!
			const distance = Math.hypot(positions[2 * other]! - positions[2 * system]!, positions[2 * other + 1]! - positions[2 * system + 1]!)
			nearest[system] = Math.min(nearest[system]!, distance)
		}
	}
	return nearest.sort()[systemCount >> 1]!
}

function _disk({ positions, systemCount, radius }: Galaxy): THREE.Vector2 {
	let core = Number.POSITIVE_INFINITY
	for (let system = 0; system < systemCount; system++) core = Math.min(core, Math.hypot(positions[2 * system]!, positions[2 * system + 1]!))
	return new THREE.Vector2(core, radius * DISK_SHARE)
}

function create({ scene, galaxy, palette }: TerritoryParams): TerritoryLayer {
	const { positions, systemCount } = galaxy
	const spacing = _spacing(galaxy)

	const owners = new Int16Array(_rows(systemCount)).fill(CLAIM.NONE)
	const ownerTable = _table({ data: owners, format: THREE.RedIntegerFormat, type: THREE.ShortType })
	ownerTable.internalFormat = "R16I"
	const sites = new Float32Array(_rows(systemCount) * 2)
	sites.set(positions)
	const siteTable = _table({ data: sites, format: THREE.RGFormat, type: THREE.FloatType })
	const colors = new Uint8Array(_rows(palette.length) * 4)
	for (const [nation, { r, g, b }] of palette.entries()) colors.set([r * 255, g * 255, b * 255, 255], nation * 4)
	const paletteTable = _table({ data: colors, format: THREE.RGBAFormat, type: THREE.UnsignedByteType })

	const disc = new THREE.InstancedBufferGeometry()
	disc.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
	disc.setAttribute("aSite", new THREE.InstancedBufferAttribute(positions, 2))
	disc.instanceCount = systemCount
	const regionMaterial = new THREE.ShaderMaterial({
		uniforms: { uReach: { value: spacing * STYLE.fadeEnd } },
		vertexShader: REGION_VERTEX_SHADER,
		fragmentShader: REGION_FRAGMENT_SHADER,
		blending: THREE.NoBlending,
		side: THREE.DoubleSide,
	})
	const regions = new THREE.Mesh(disc, regionMaterial)
	regions.frustumCulled = false
	const regionScene = new THREE.Scene()
	regionScene.add(regions)
	const target = new THREE.WebGLRenderTarget(1, 1, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter })

	const uniforms = {
		uRegions: { value: target.texture },
		uSites: { value: siteTable },
		uOwner: { value: ownerTable },
		uPalette: { value: paletteTable },
		uFrame: { value: new THREE.Vector4() },
		uSize: { value: new THREE.Vector2() },
		uOpacity: { value: STYLE.opacity },
		uBorderOpacity: { value: STYLE.borderOpacity },
		uBorderPx: { value: 1 },
		uFadeStart: { value: spacing * STYLE.fadeStart },
		uFadeEnd: { value: spacing * STYLE.fadeEnd },
		uDisk: { value: _disk(galaxy) },
		uUnclaimed: { value: new THREE.Color().setStyle(STYLE.unclaimed, THREE.LinearSRGBColorSpace) },
	}
	const paintMaterial = new THREE.ShaderMaterial({
		uniforms,
		vertexShader: PAINT_VERTEX_SHADER,
		fragmentShader: PAINT_FRAGMENT_SHADER,
		transparent: true,
		depthTest: false,
		depthWrite: false,
	})
	const paint = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paintMaterial)
	paint.frustumCulled = false
	paint.renderOrder = -1
	scene.add(paint)

	const size = new THREE.Vector2()
	const view = new THREE.Vector4()

	return {
		spacing,
		set(system, nation) {
			owners[system] = nation
		},
		commit() {
			ownerTable.needsUpdate = true
		},
		style({ borderHalfWidthPx, borderOpacity, opacity }) {
			uniforms.uBorderPx.value = borderHalfWidthPx
			uniforms.uBorderOpacity.value = borderOpacity
			uniforms.uOpacity.value = opacity
		},
		compile({ renderer, camera }) {
			renderer.setRenderTarget(target)
			const compiled = renderer.compileAsync(regionScene, camera)
			renderer.setRenderTarget(null)
			return compiled
		},
		prepare({ renderer, camera }) {
			renderer.getDrawingBufferSize(size)
			view.set(camera.left, camera.bottom, camera.right, camera.top)
			if (view.equals(uniforms.uFrame.value) && size.equals(uniforms.uSize.value)) return
			uniforms.uFrame.value.copy(view)
			uniforms.uSize.value.copy(size)
			target.setSize(size.x, size.y)
			renderer.setRenderTarget(target)
			renderer.render(regionScene, camera)
			renderer.setRenderTarget(null)
		},
		dispose() {
			for (const resource of [disc, regionMaterial, paint.geometry, paintMaterial, target, ownerTable, siteTable, paletteTable]) resource.dispose()
		},
	}
}

export const TERRITORY = { create }
