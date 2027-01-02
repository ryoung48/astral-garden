import * as THREE from "three"
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js"
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js"
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js"
import { SIZES } from "@/model/galaxy/sizes"
import type { Galaxy } from "@/model/galaxy/types"
import { TOKENS } from "@/ui/components/tokens"
import { FRAME } from "@/ui/frame"
import { MARKS } from "@/ui/map/marks"
import { NAMES } from "@/ui/map/names"
import { NEBULAE } from "@/ui/map/nebulae"
import type { NebulaLayer } from "@/ui/map/nebulae/types"
import { OVERLAY } from "@/ui/map/overlay"
import type { SceneHandle, SceneParams } from "@/ui/map/scene/types"
import { STARS } from "@/ui/map/stars"
import type { StarLayer } from "@/ui/map/stars/types"
import { YIELDS } from "@/ui/map/yields"
import { DUST_WORKER } from "@/ui/workers/dust"
import { SCENERY_WORKER } from "@/ui/workers/scenery"

const STYLE = TOKENS.map
const FAMILIAR_SYSTEMS = SIZES.SYSTEMS[SIZES.indexOf(SIZES.DEFAULT)]!
const FAMILIAR_MARGIN = 1.2
const DUST_SPAN = 2.4
const CROWDED_SYSTEMS = 2000
const NO_SYSTEM = -1

function _fit(galaxy: Galaxy): number {
	return galaxy.systemCount <= FAMILIAR_SYSTEMS * FAMILIAR_MARGIN ? 1 : Math.sqrt(FAMILIAR_SYSTEMS / galaxy.systemCount)
}

function _lanes({ positions, lanes, laneCount }: Galaxy) {
	const points = new Float32Array(laneCount * 6)
	for (let i = 0; i < laneCount * 2; i++) {
		points[3 * i] = positions[2 * lanes[i]!]!
		points[3 * i + 1] = positions[2 * lanes[i]! + 1]!
	}
	const geometry = new LineSegmentsGeometry()
	geometry.setPositions(points)
	const material = new LineMaterial({ color: STYLE.lane, linewidth: STYLE.laneWidthPx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
	return new LineSegments2(geometry, material)
}

function create({
	canvas,
	yields: yieldsCanvas,
	names: namesCanvas,
	frame: frameElement,
	galaxy,
	seed,
	nations,
	onPick,
	onHover,
	onReady,
}: SceneParams): SceneHandle {
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
	renderer.setPixelRatio(window.devicePixelRatio)
	const scene = new THREE.Scene()
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20000)
	camera.position.z = 1000
	const lanes = _lanes(galaxy)
	scene.add(lanes)
	let stars: StarLayer | null = null
	let nebulae: NebulaLayer | null = null

	const fit = _fit(galaxy)
	const farthest = STYLE.zoomMin * fit
	let zoom = farthest
	const center = new THREE.Vector2()
	let frame = 0
	let ready = false
	const compiling: Promise<unknown>[] = []
	let disposed = false
	let dragged = 0
	let hovered = NO_SYSTEM
	let dust: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> | null = null

	const marks = MARKS.create({ scene, positions: galaxy.positions })
	let marked = false
	const yields = YIELDS.create({ canvas: yieldsCanvas, galaxy, seed, onChange: () => requestDraw() })
	const overlay = OVERLAY.create({ scene, galaxy, onChange: () => requestDraw() })

	const names = NAMES.create({ canvas: namesCanvas, galaxy, names: nations, spacing: overlay.spacing, onChange: () => requestDraw() })

	let view = FRAME.measure({ stage: canvas, frame: frameElement })
	const worldPerPixel = () => (2 * galaxy.radius * farthest * STYLE.viewMargin) / (zoom * Math.min(view.width, view.height))

	function draw(): void {
		frame = 0
		const scale = worldPerPixel()
		camera.left = center.x - view.x * scale
		camera.right = camera.left + canvas.clientWidth * scale
		camera.top = center.y + view.y * scale
		camera.bottom = camera.top - canvas.clientHeight * scale
		camera.updateProjectionMatrix()
		const closeness = Math.min(1, zoom)
		const spacingPx = overlay.spacing / worldPerPixel()
		const { coarsePx, finePx, starShare, coarseStarPx, coarseStarOpacity } = STYLE.detail
		const detail = THREE.MathUtils.smoothstep(spacingPx, coarsePx, finePx)
		const roomy = Math.max(STYLE.starMinPx, Math.min(STYLE.starMaxPx, STYLE.starPx * Math.sqrt(zoom * closeness)))
		const diameter = Math.min(roomy, Math.max(coarseStarPx, spacingPx * starShare))
		const separationPx = Math.max(STYLE.stars.clusterMinPx * Math.min(1, Math.sqrt(CROWDED_SYSTEMS / galaxy.systemCount)), diameter * STYLE.stars.clusterShare)
		stars?.style({
			sizePx: diameter * window.devicePixelRatio,
			spreadWorld: separationPx * worldPerPixel() * THREE.MathUtils.clamp(zoom / farthest - 1, 0, 1),
			opacity: THREE.MathUtils.lerp(coarseStarOpacity, 1, detail) * (marked ? STYLE.mark.dimmed : 1),
		})
		marks.style({
			sizePx: THREE.MathUtils.clamp(diameter * STYLE.mark.starShare, STYLE.mark.minPx, STYLE.mark.maxPx) * window.devicePixelRatio,
			strokePx: STYLE.mark.strokePx * window.devicePixelRatio,
		})
		const { territory } = STYLE
		overlay.scale({
			detail,
			ringPx: Math.min(STYLE.ringMaxPx, Math.max(STYLE.ringMinPx, STYLE.ringPx * closeness, diameter * STYLE.ringStarShare)) * window.devicePixelRatio,
			borderHalfWidthPx: Math.max((galaxy.radius * fit * territory.borderWidthShare) / worldPerPixel(), territory.borderMinPx) * window.devicePixelRatio,
			territoryOpacity: territory.opacity * (1 + territory.farGain * (1 - closeness)),
		})
		lanes.material.opacity = Math.min(STYLE.laneOpacity.max, STYLE.laneOpacity.base + zoom * STYLE.laneOpacity.perZoom) * closeness * detail
		lanes.visible = detail > 0
		if (dust) dust.material.opacity = Math.max(STYLE.dustOpacity.min, STYLE.dustOpacity.max / Math.sqrt(zoom / farthest))
		overlay.prepare({ renderer, camera })
		renderer.render(scene, camera)
		names.draw({ left: camera.left, top: camera.top, scale, dimmed: marked })
		yields.draw({ left: camera.left, top: camera.top, scale, starPx: diameter, spacingPx })
	}

	function requestDraw(): void {
		if (ready && frame === 0) frame = requestAnimationFrame(draw)
	}

	function resize(): void {
		const width = Math.max(canvas.clientWidth, 1)
		const height = Math.max(canvas.clientHeight, 1)
		view = FRAME.measure({ stage: canvas, frame: frameElement })
		renderer.setSize(width, height, false)
		lanes.material.resolution.set(width, height)
		overlay.resize({ width, height })
		requestDraw()
	}

	const clampZoom = (wanted: number) => THREE.MathUtils.clamp(wanted, farthest, STYLE.zoomMax)

	function zoomAt(event: WheelEvent): void {
		event.preventDefault()
		const rect = canvas.getBoundingClientRect()
		const before = worldPerPixel()
		zoom = clampZoom(zoom * STYLE.zoomStep ** -event.deltaY)
		const change = before - worldPerPixel()
		center.x += (event.clientX - rect.left - view.x) * change
		center.y -= (event.clientY - rect.top - view.y) * change
		requestDraw()
	}

	function hover(system: number): void {
		if (system === hovered) return
		hovered = system
		canvas.style.cursor = system === NO_SYSTEM ? "" : "pointer"
		onHover(system === NO_SYSTEM ? null : system)
	}

	const leave = () => hover(NO_SYSTEM)

	function pan(event: PointerEvent): void {
		if (!canvas.hasPointerCapture(event.pointerId)) {
			hover(pick(event))
			return
		}
		dragged += Math.abs(event.movementX) + Math.abs(event.movementY)
		const scale = worldPerPixel()
		center.x -= event.movementX * scale
		center.y += event.movementY * scale
		requestDraw()
	}

	function pick(event: MouseEvent): number {
		const rect = canvas.getBoundingClientRect()
		const scale = worldPerPixel()
		const x = center.x + (event.clientX - rect.left - view.x) * scale
		const y = center.y - (event.clientY - rect.top - view.y) * scale
		let nearest = (STYLE.pickPx * scale) ** 2
		let picked = NO_SYSTEM
		for (let system = 0; system < galaxy.systemCount; system++) {
			const distance = (galaxy.positions[2 * system]! - x) ** 2 + (galaxy.positions[2 * system + 1]! - y) ** 2
			if (distance >= nearest) continue
			nearest = distance
			picked = system
		}
		return picked
	}

	function open(event: MouseEvent): void {
		if (dragged > STYLE.clickSlackPx) return
		const system = pick(event)
		if (system !== NO_SYSTEM) onPick(system)
	}

	const grab = (event: PointerEvent) => {
		dragged = 0
		canvas.setPointerCapture(event.pointerId)
	}

	function compile(layers: THREE.Object3D[]): void {
		compiling.push(...layers.map((layer) => renderer.compileAsync(layer, camera, scene)))
	}

	async function addDust(): Promise<void> {
		const span = galaxy.radius * DUST_SPAN
		const bitmap = await DUST_WORKER.draw({ positions: galaxy.positions, span, fit })
		if (disposed) return
		const texture = new THREE.CanvasTexture(bitmap)
		texture.colorSpace = THREE.SRGBColorSpace
		const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
		dust = new THREE.Mesh(new THREE.PlaneGeometry(span, span), material)
		dust.position.z = -20
		dust.renderOrder = -2
		compile([dust])
		scene.add(dust)
	}

	async function addScenery(): Promise<void> {
		const built = await SCENERY_WORKER.build({ seed, positions: galaxy.positions, homes: galaxy.homes })
		if (disposed) return
		stars = STARS.create(built)
		nebulae = NEBULAE.create({ centers: built.nebulae })
		const layers = [nebulae.mesh, ...stars.meshes]
		compile(layers)
		scene.add(...layers)
	}

	async function reveal(): Promise<void> {
		compile([scene])
		compiling.push(overlay.compile({ renderer, camera }))
		await Promise.all([addDust(), addScenery()])
		await Promise.all(compiling)
		if (disposed) return
		ready = true
		requestDraw()
		onReady()
	}

	function release(): void {
		overlay.dispose()
		marks.dispose()
		lanes.geometry.dispose()
		lanes.material.dispose()
		stars?.dispose()
		nebulae?.dispose()
		dust?.geometry.dispose()
		dust?.material.map?.dispose()
		dust?.material.dispose()
		renderer.dispose()
	}

	const observer = new ResizeObserver(resize)
	observer.observe(canvas)
	observer.observe(frameElement)
	canvas.addEventListener("pointerdown", grab)
	canvas.addEventListener("pointermove", pan)
	canvas.addEventListener("pointerleave", leave)
	canvas.addEventListener("click", open)
	canvas.addEventListener("wheel", zoomAt, { passive: false })
	resize()
	void reveal()

	return {
		update(snapshot) {
			names.update(snapshot)
			overlay.update(snapshot)
		},
		mark(systems) {
			marked = systems !== null
			marks.set(systems)
			yields.only(systems)
			requestDraw()
		},
		fit() {
			center.set(0, 0)
			zoom = farthest
			requestDraw()
		},
		zoomBy(direction) {
			zoom = clampZoom(zoom * STYLE.zoomButtonStep ** direction)
			requestDraw()
		},
		focus(system) {
			center.fromArray(galaxy.positions, 2 * system)
			zoom = Math.max(zoom, STYLE.zoomFocus)
			requestDraw()
		},
		dispose() {
			disposed = true
			yields.dispose()
			names.dispose()
			cancelAnimationFrame(frame)
			observer.disconnect()
			canvas.removeEventListener("pointerdown", grab)
			canvas.removeEventListener("pointermove", pan)
			canvas.removeEventListener("pointerleave", leave)
			canvas.removeEventListener("click", open)
			canvas.removeEventListener("wheel", zoomAt)
			void Promise.all(compiling).then(release)
		},
	}
}

export const SCENE = { create }
