import type React from "react"
import { useLayoutEffect, useMemo, useRef } from "react"
import { STAR } from "@/model/star"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import { CLIMATE_STATS } from "@/model/system/stats/climates"
import type { Stat } from "@/shared/stat/types"
import { TEXT } from "@/shared/text"
import { CLIMATE_TOKENS } from "@/ui/components/climate-tokens"
import { Distribution } from "@/ui/components/composites/Distribution"
import { StatReadout } from "@/ui/components/composites/StatReadout"
import { Tabs } from "@/ui/components/composites/Tabs"
import { Disclosure } from "@/ui/components/primitives/Disclosure"
import { Row } from "@/ui/components/primitives/Row"
import { Swatch } from "@/ui/components/primitives/Swatch"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import { SYSTEM_PAINT } from "@/ui/system/paint"
import type { InspectorTab, SceneProps } from "@/ui/system/types"

const PORTRAIT_PIXELS = 192

type BodiesProps = Pick<SceneProps, "system" | "selected" | "onSelect"> & {
	names: string[]
	open: ReadonlySet<number>
	onToggle: (entity: number) => void
}

const intoView = (row: HTMLLIElement | null) => row?.scrollIntoView({ block: "nearest" })

const Bodies: React.FC<BodiesProps> = ({ system, selected, onSelect, names, open, onToggle }) => {
	const rows = useMemo(
		() =>
			ENTITIES.listed({ system, entity: STAR.PRIMARY }).map((entity) => ({
				entity,
				above: ENTITIES.above({ system, entity }),
				below: ENTITIES.below({ system, entity }).length,
			})),
		[system],
	)
	const shown = rows.filter(({ above }) => above.every((host) => open.has(host)))

	return (
		<ul className="system-bodies" aria-label="Bodies in this system">
			{shown.map(({ entity, above, below }) => (
				<li key={entity} ref={entity === selected ? intoView : null} style={{ paddingLeft: `calc(${above.length} * var(--space-3))` }}>
					{below > 0 && <Disclosure label={`Bodies around ${names[entity]}`} open={open.has(entity)} onToggle={() => onToggle(entity)} />}
					<Row layout="body" aria-pressed={entity === selected} onClick={() => onSelect(entity)}>
						<span>
							<Swatch color={SYSTEM_PAINT.color({ system, entity })} shape="body" />
							{names[entity]}
							{below > 0 && <small>{TEXT.figure(below)}</small>}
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
	within: string
	catalog: Stat
	tab: InspectorTab
	onTab: (tab: InspectorTab) => void
	open: ReadonlySet<number>
	onToggle: (entity: number) => void
}

export const SystemInspector: React.FC<SystemInspectorProps> = ({
	system,
	seed,
	surfaces,
	rocks,
	selected,
	onSelect,
	names,
	title,
	within,
	catalog,
	tab,
	onTab,
	open,
	onToggle,
}) => {
	const portrait = useRef<HTMLCanvasElement>(null)
	useLayoutEffect(
		() => SYSTEM_PAINT.portrait({ canvas: portrait.current!, system, entity: selected, seed, surfaces, rocks }),
		[system, selected, seed, surfaces, rocks],
	)

	const stats = useMemo(() => SYSTEM_STATS.entity({ system, entity: selected, within }), [system, selected, within])
	const climates = useMemo(() => CLIMATE_STATS.of({ system, entity: selected }), [system, selected])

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
					<h2>
						<Tooltip stat={{ inputs: [{ label: catalog.label, value: catalog.value }, ...catalog.inputs] }} side="beside">
							<button type="button">{title}</button>
						</Tooltip>
					</h2>
					<small>{SYSTEM_STATS.kind({ system, entity: selected })}</small>
				</div>
			</div>
			{tab === "details" ? (
				<div className="system-stats">
					{stats.map((stat) => (
						<StatReadout key={stat.label} stat={stat} side="beside" />
					))}
					{climates.map(({ label, shares }) => (
						<Distribution key={label} label={label} parts={shares.map((share) => ({ ...share, color: CLIMATE_TOKENS[label][share.zone]! }))} />
					))}
				</div>
			) : (
				<Bodies system={system} selected={selected} onSelect={onSelect} names={names} open={open} onToggle={onToggle} />
			)}
		</>
	)
}
