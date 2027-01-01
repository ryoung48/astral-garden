import type React from "react"
import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { STAR } from "@/model/star"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import { StatReadout } from "@/ui/components/composites/StatReadout"
import { Row } from "@/ui/components/primitives/Row"
import { SectionHead } from "@/ui/components/primitives/SectionHead"
import { Swatch } from "@/ui/components/primitives/Swatch"
import { SYSTEM_PAINT } from "@/ui/system/paint"
import type { SceneProps } from "@/ui/system/types"

const PORTRAIT_PIXELS = 192

export const SystemInspector: React.FC<Omit<SceneProps, "layout"> & { names: string[] }> = ({ system, seed, giants, selected, onSelect, names }) => {
	const portrait = useRef<HTMLCanvasElement>(null)
	const list = useRef<HTMLUListElement>(null)
	const listed = useMemo(() => ENTITIES.listed({ system, entity: STAR.PRIMARY }), [system])
	useLayoutEffect(() => SYSTEM_PAINT.portrait({ canvas: portrait.current!, system, entity: selected, seed, giants }), [system, selected, seed, giants])

	useEffect(() => {
		list.current!.children[listed.indexOf(selected)]!.scrollIntoView({ block: "nearest" })
	}, [listed, selected])

	return (
		<>
			<div className="system-identity">
				<canvas ref={portrait} width={PORTRAIT_PIXELS} height={PORTRAIT_PIXELS} />
				<div>
					<h2>{names[selected]}</h2>
					<small>{SYSTEM_STATS.kind({ system, entity: selected })}</small>
				</div>
			</div>
			<div className="system-stats">
				{SYSTEM_STATS.entity({ system, entity: selected }).map((stat) => (
					<StatReadout key={stat.label} stat={stat} side="beside" />
				))}
			</div>
			<SectionHead title={`${names.length} bodies`} note="Type" />
			<ul ref={list} className="system-bodies" aria-label="Bodies in this system">
				{listed.map((entity) => (
					<li key={entity}>
						<Row layout="body" aria-pressed={entity === selected} onClick={() => onSelect(entity)}>
							<span style={{ paddingLeft: `calc(${ENTITIES.depth({ system, entity })} * var(--space-3))` }}>
								<Swatch color={SYSTEM_PAINT.color({ system, entity })} shape="body" />
								{names[entity]}
							</span>
							<small>{SYSTEM_STATS.kind({ system, entity })}</small>
						</Row>
					</li>
				))}
			</ul>
		</>
	)
}
