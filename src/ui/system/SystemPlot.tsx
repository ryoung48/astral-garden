import type React from "react"
import { useEffect, useMemo, useRef } from "react"
import { DEPOSITS } from "@/model/system/deposits"
import { ENTITIES } from "@/model/system/entities"
import type { YieldRow } from "@/ui/art/resources/types"
import { YieldBadge } from "@/ui/components/composites/YieldBadge"
import { TOKENS } from "@/ui/components/tokens"
import { LAYOUT } from "@/ui/system/layout"
import { SYSTEM_PAINT } from "@/ui/system/paint"
import { TAGS } from "@/ui/system/tags"
import type { CameraHandle, SceneProps } from "@/ui/system/types"

const STYLE = TOKENS.system

export const SystemPlot: React.FC<SceneProps & { view: CameraHandle; names: string[]; rows: (YieldRow | null)[] }> = ({
	system,
	layout,
	seed,
	surfaces,
	rocks,
	selected,
	onSelect,
	view,
	names,
	rows,
}) => {
	const { plot, size, eye, unit, pan, focus } = view
	const canvas = useRef<HTMLCanvasElement>(null)
	const belts = useMemo(() => SYSTEM_PAINT.belts({ system, layout, seed }), [system, layout, seed])
	const tags = useMemo(() => TAGS.place({ system, layout, names, rows, selected, unit }), [system, layout, names, rows, selected, unit])

	useEffect(() => {
		const frame = requestAnimationFrame(() => {
			if (size.width > 0) SYSTEM_PAINT.scene({ canvas: canvas.current!, system, layout, seed, belts, surfaces, rocks, selected, camera: eye, size, unit })
		})
		return () => cancelAnimationFrame(frame)
	}, [system, layout, seed, belts, surfaces, rocks, selected, eye, size, unit])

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
				viewBox={`${eye.x - width / 2} ${eye.y - height / 2} ${width} ${height}`}
				onPointerDown={(event) => {
					if (!(event.target as Element).closest("[data-entity], [data-badge]")) event.currentTarget.setPointerCapture(event.pointerId)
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
							r={Math.max(LAYOUT.shownRadius({ system, layout, entity, unit }) + STYLE.hitMargin, STYLE.hitPx * unit)}
							onClick={() => onSelect(entity)}
							onDoubleClick={() => focus(entity)}
						>
							<title>{names[entity]}</title>
						</circle>
					))}
				{tags.names.map((tag) => (
					<text key={tag.entity} x={tag.x} y={tag.y} fontSize={STYLE.label.fontPx * unit} strokeWidth={STYLE.label.haloPx * unit}>
						{tag.name}
					</text>
				))}
				{tags.badges.map(({ entity, row, x, y, width, height }) => (
					// biome-ignore lint/a11y/noStaticElementInteractions: the body list offers the same selection to keyboards
					<g
						key={entity}
						data-badge={entity}
						transform={`translate(${x - width / 2} ${y - height / 2}) scale(${unit})`}
						onClick={() => onSelect(entity)}
						onDoubleClick={() => focus(entity)}
					>
						<title>
							{[
								names[entity],
								...row.items.map(({ label, value }) => `${label} ${value}`.trim()),
								...(DEPOSITS.isHabitable({ system, entity }) ? ["A month, fully populated"] : []),
							].join("\n")}
						</title>
						<YieldBadge row={row} />
					</g>
				))}
			</svg>
		</div>
	)
}
