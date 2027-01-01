import type React from "react"
import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import { STAR } from "@/model/star"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { StatReadout } from "@/ui/components/composites/StatReadout"
import { Tabs } from "@/ui/components/composites/Tabs"
import { Row } from "@/ui/components/primitives/Row"
import { Swatch } from "@/ui/components/primitives/Swatch"
import { SYSTEM_PAINT } from "@/ui/system/paint"
import type { InspectorTab, SceneProps } from "@/ui/system/types"

const PORTRAIT_PIXELS = 192

type BodiesProps = Pick<SceneProps, "system" | "selected" | "onSelect"> & { names: string[] }

const Bodies: React.FC<BodiesProps> = ({ system, selected, onSelect, names }) => {
	const list = useRef<HTMLUListElement>(null)
	const listed = useMemo(() => ENTITIES.listed({ system, entity: STAR.PRIMARY }), [system])

	useEffect(() => {
		list.current!.children[listed.indexOf(selected)]!.scrollIntoView({ block: "nearest" })
	}, [listed, selected])

	return (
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
	)
}

type SystemInspectorProps = Omit<SceneProps, "layout"> & {
	names: string[]
	title: string
	catalog: Stat
	tab: InspectorTab
	onTab: (tab: InspectorTab) => void
}

export const SystemInspector: React.FC<SystemInspectorProps> = ({ system, seed, surfaces, rocks, selected, onSelect, names, title, catalog, tab, onTab }) => {
	const portrait = useRef<HTMLCanvasElement>(null)
	useLayoutEffect(
		() => SYSTEM_PAINT.portrait({ canvas: portrait.current!, system, entity: selected, seed, surfaces, rocks }),
		[system, selected, seed, surfaces, rocks],
	)

	return (
		<>
			<Tabs
				label="Show in this panel"
				tabs={[
					{ id: "details", title: "Details" },
					{ id: "bodies", title: "Bodies", count: TEXT.figure(names.length) },
				]}
				active={tab}
				onSelect={onTab}
			/>
			<div className="system-identity">
				<canvas ref={portrait} width={PORTRAIT_PIXELS} height={PORTRAIT_PIXELS} />
				<div>
					<h2>{title}</h2>
					<small>{SYSTEM_STATS.kind({ system, entity: selected })}</small>
				</div>
			</div>
			{tab === "details" ? (
				<div className="system-stats">
					{[catalog, ...SYSTEM_STATS.entity({ system, entity: selected })].map((stat) => (
						<StatReadout key={stat.label} stat={stat} side="beside" />
					))}
				</div>
			) : (
				<Bodies system={system} selected={selected} onSelect={onSelect} names={names} />
			)}
		</>
	)
}
