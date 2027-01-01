import type React from "react"
import { useEffect, useMemo, useRef } from "react"
import { ENTITIES } from "@/model/system/entities"
import { Button } from "@/ui/components/primitives/Button"
import { TOKENS } from "@/ui/components/tokens"
import { SYSTEM_PAINT } from "@/ui/system/paint"
import { TAGS } from "@/ui/system/tags"
import type { CameraHandle, SceneProps } from "@/ui/system/types"

const STYLE = TOKENS.system

export const SystemPlot: React.FC<SceneProps & { view: CameraHandle; names: string[] }> = ({
	system,
	layout,
	seed,
	surfaces,
	selected,
	onSelect,
	view,
	names,
}) => {
	const { plot, size, camera, unit, zoomBy, pan, focus, reset } = view
	const canvas = useRef<HTMLCanvasElement>(null)
	const belts = useMemo(() => SYSTEM_PAINT.belts({ system, layout, seed }), [system, layout, seed])
	const tags = useMemo(() => TAGS.place({ system, layout, names, selected, unit }), [system, layout, names, selected, unit])

	useEffect(() => {
		const frame = requestAnimationFrame(() => {
			if (size.width > 0) SYSTEM_PAINT.scene({ canvas: canvas.current!, system, layout, seed, belts, surfaces, selected, camera, size, unit })
		})
		return () => cancelAnimationFrame(frame)
	}, [system, layout, seed, belts, surfaces, selected, camera, size, unit])

	const width = size.width * unit
	const height = size.height * unit
	const entities = names.map((_, entity) => entity)
	const isBelt = (entity: number) => ENTITIES.isBelt({ system, entity })
	return (
		<div className="system-plot" ref={plot}>
			<canvas ref={canvas} />
			<svg
				aria-label="System diagram. Drag to pan, scroll to zoom."
				role="img"
				viewBox={`${camera.x - width / 2} ${camera.y - height / 2} ${width} ${height}`}
				onPointerDown={(event) => {
					if (!(event.target as Element).closest("[data-entity]")) event.currentTarget.setPointerCapture(event.pointerId)
				}}
				onPointerMove={(event) => {
					if (event.currentTarget.hasPointerCapture(event.pointerId)) pan({ x: event.movementX, y: event.movementY })
				}}
			>
				{entities.filter(isBelt).map((entity) => (
					// biome-ignore lint/a11y/noStaticElementInteractions: the body list offers the same selection to keyboards
					<circle
						key={entity}
						data-entity={entity}
						className="system-belt"
						cx={layout.x[entity]}
						cy={layout.y[entity]}
						r={layout.orbit[entity]}
						strokeWidth={STYLE.beltWidth}
						onClick={() => onSelect(entity)}
					>
						<title>{names[entity]}</title>
					</circle>
				))}
				{entities
					.filter((entity) => !isBelt(entity))
					.map((entity) => (
						// biome-ignore lint/a11y/noStaticElementInteractions: the body list offers the same selection to keyboards
						<circle
							key={entity}
							data-entity={entity}
							className={entity === selected ? "system-target" : "system-hit"}
							cx={layout.x[entity]}
							cy={layout.y[entity]}
							r={Math.max(layout.radius[entity]! + STYLE.hitMargin, STYLE.hitPx * unit)}
							onClick={() => onSelect(entity)}
							onDoubleClick={() => focus(entity)}
						>
							<title>{names[entity]}</title>
						</circle>
					))}
				{tags.map((tag) => (
					<text key={tag.entity} x={tag.x} y={tag.y} fontSize={STYLE.label.fontPx * unit} strokeWidth={STYLE.label.haloPx * unit}>
						{tag.name}
					</text>
				))}
			</svg>
			<div className="system-zoom">
				<Button variant="plain" aria-label="Zoom out" disabled={camera.zoom <= 1} onClick={() => zoomBy(1 / STYLE.zoomStep)}>
					−
				</Button>
				<Button variant="plain" onClick={reset}>
					Fit system
				</Button>
				<Button variant="plain" aria-label="Zoom in" disabled={camera.zoom >= STYLE.zoomMax} onClick={() => zoomBy(STYLE.zoomStep)}>
					+
				</Button>
			</div>
		</div>
	)
}
