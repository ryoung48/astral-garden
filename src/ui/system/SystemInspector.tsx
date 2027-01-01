import type React from "react"
import { useLayoutEffect, useMemo, useRef } from "react"
import { STAR } from "@/model/star"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import { StatRow } from "@/ui/components/composites/StatRow"
import { SYSTEM_PAINT } from "@/ui/system/paint"
import type { SceneProps } from "@/ui/system/types"

const PORTRAIT_PIXELS = 192

export const SystemInspector: React.FC<Omit<SceneProps, "layout"> & { names: string[] }> = ({ system, seed, surfaces, selected, onSelect, names }) => {
	const portrait = useRef<HTMLCanvasElement>(null)
	const listed = useMemo(() => ENTITIES.listed({ system, entity: STAR.PRIMARY }), [system])
	useLayoutEffect(() => SYSTEM_PAINT.portrait({ canvas: portrait.current!, system, entity: selected, seed, surfaces }), [system, selected, seed, surfaces])

	return (
		<aside className="system-inspector">
			<div className="system-identity">
				<canvas ref={portrait} width={PORTRAIT_PIXELS} height={PORTRAIT_PIXELS} />
				<div>
					<h2>{names[selected]}</h2>
					<p className="micro">{SYSTEM_STATS.kind({ system, entity: selected })}</p>
				</div>
			</div>
			{SYSTEM_STATS.entity({ system, entity: selected }).map((stat) => (
				<StatRow key={stat.label} stat={stat} />
			))}
			<h3 className="micro">System bodies · {names.length}</h3>
			<ul>
				{listed.map((entity) => (
					<li key={entity}>
						<button type="button" aria-pressed={entity === selected} onClick={() => onSelect(entity)}>
							<i style={{ background: SYSTEM_PAINT.color({ system, entity }) }} />
							<span>{names[entity]}</span>
							<small>{SYSTEM_STATS.kind({ system, entity })}</small>
						</button>
					</li>
				))}
			</ul>
		</aside>
	)
}
