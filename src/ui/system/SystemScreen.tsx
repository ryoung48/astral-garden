import type React from "react"
import { useMemo, useState } from "react"
import { NAMING } from "@/model/naming"
import { STAR } from "@/model/star"
import { SYSTEM } from "@/model/system"
import { DEPOSITS } from "@/model/system/deposits"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import { SURVEY } from "@/model/system/survey"
import { RESOURCE_ART } from "@/ui/art/resources"
import { Shell } from "@/ui/components/composites/Shell"
import { StatReadout } from "@/ui/components/composites/StatReadout"
import { ViewTools } from "@/ui/components/composites/ViewTools"
import { Button } from "@/ui/components/primitives/Button"
import { Icon } from "@/ui/components/primitives/Icon"
import { TOKENS } from "@/ui/components/tokens"
import { LAYOUT } from "@/ui/system/layout"
import { SystemInspector } from "@/ui/system/SystemInspector"
import { SystemPlot } from "@/ui/system/SystemPlot"
import type { InspectorTab, SystemScreenProps } from "@/ui/system/types"
import { useCamera } from "@/ui/system/useCamera"
import { useRocks } from "@/ui/system/useRocks"
import { useSurfaces } from "@/ui/system/useSurfaces"
import "./system.css"

export const SystemScreen: React.FC<SystemScreenProps> = ({ seed, system: index, entity: first, capital, naming, snapshot, transport, onBack }) => {
	const system = useMemo(() => SYSTEM.generate({ seed, system: index, capital }), [seed, index, capital])
	const layout = useMemo(() => LAYOUT.build({ system, index }), [system, index])
	const [selected, setSelected] = useState(first)
	const [tab, setTab] = useState<InspectorTab>("details")
	const [open, setOpen] = useState<ReadonlySet<number>>(
		() => new Set([STAR.PRIMARY, ...Array.from({ length: system.stars.count }, (_, star) => star), ...ENTITIES.above({ system, entity: first })]),
	)
	const view = useCamera(layout)
	const rows = useMemo(
		() =>
			Array.from({ length: layout.count }, (_, entity) =>
				RESOURCE_ART.row({ amounts: DEPOSITS.of({ system, entity }), score: SURVEY.habitability({ system, entity }) }),
			),
		[system, layout],
	)
	const surfaces = useSurfaces({ system, layout, selected })
	const rocks = useRocks()
	const place = { naming, snapshot, system: index }
	const title = NAMING.system(place)
	const nation = NAMING.claimant(place)
	const named = useMemo(() => NAMING.bodies({ naming, nation, system: index, title, bodies: system }), [naming, nation, index, title, system])
	const names = useMemo(() => {
		const nameOf = (entity: number) =>
			ENTITIES.isStar({ system: named, entity }) || ENTITIES.isRogue({ system: named, entity })
				? ENTITIES.designation({ system: named, entity, within: title })
				: ENTITIES.name({ system: named, entity })
		return Array.from({ length: layout.count }, (_, entity) => nameOf(entity))
	}, [named, layout, title])
	const scene = { system, seed: `${seed}:${index}`, surfaces, rocks, selected, names }
	const pick = (entity: number) => {
		setSelected(entity)
		setTab("details")
		setOpen((shown) => new Set([...shown, ...ENTITIES.above({ system, entity })]))
	}
	const toggle = (entity: number) =>
		setOpen((shown) => (shown.has(entity) ? new Set([...shown].filter((other) => other !== entity)) : new Set([...shown, entity])))
	const inspect = (entity: number) => {
		setSelected(entity)
		if (ENTITIES.isBelt({ system, entity })) view.reset()
		else view.focus(entity)
	}

	return (
		<Shell
			frame={view.frame}
			transport={transport}
			lead={
				<Button variant="plain" aria-label="Galaxy map" title="Back to the galaxy map (Esc)" onClick={onBack}>
					<Icon name="back" />
				</Button>
			}
			title={title}
			subtitle={NAMING.owner(place)}
			readings={SYSTEM_STATS.overview(named).map((stat) => <StatReadout key={stat.label} stat={stat} side="below" />)}
			rail={
				<SystemInspector
					{...scene}
					system={named}
					title={ENTITIES.designation({ system: named, entity: selected, within: title })}
					within={title}
					catalog={NAMING.catalog({ ...place, bodies: system, entity: selected })}
					tab={tab}
					onTab={setTab}
					onSelect={inspect}
					open={open}
					onToggle={toggle}
				/>
			}
			status="Click a body for details, double-click to zoom in"
			tools={<ViewTools onZoom={view.zoomBy} onFit={view.reset} atFarthest={view.camera.zoom <= 1} atNearest={view.camera.zoom >= TOKENS.system.zoomMax} />}
		>
			<SystemPlot {...scene} rows={rows} layout={layout} view={view} onSelect={pick} />
		</Shell>
	)
}
