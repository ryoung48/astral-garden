import type React from "react"
import { useMemo, useState } from "react"
import { CLAIM } from "@/model/claim"
import { NATION } from "@/model/nation"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import { Shell } from "@/ui/components/composites/Shell"
import { StatReadout } from "@/ui/components/composites/StatReadout"
import { ViewTools } from "@/ui/components/composites/ViewTools"
import { Button } from "@/ui/components/primitives/Button"
import { Icon } from "@/ui/components/primitives/Icon"
import { TOKENS } from "@/ui/components/tokens"
import { LAYOUT } from "@/ui/system/layout"
import { SystemInspector } from "@/ui/system/SystemInspector"
import { SystemPlot } from "@/ui/system/SystemPlot"
import type { SystemScreenProps } from "@/ui/system/types"
import { useCamera } from "@/ui/system/useCamera"
import { useGiants } from "@/ui/system/useGiants"
import "./system.css"

export const SystemScreen: React.FC<SystemScreenProps> = ({ seed, system: index, snapshot, transport, onBack }) => {
	const system = useMemo(() => SYSTEM.generate({ seed, system: index }), [seed, index])
	const layout = useMemo(() => LAYOUT.build({ system, index }), [system, index])
	const names = useMemo(() => Array.from({ length: layout.count }, (_, entity) => ENTITIES.name({ system, entity })), [system, layout])
	const [selected, setSelected] = useState(0)
	const view = useCamera(layout)
	const giants = useGiants(system)
	const owner = snapshot?.owner[index] ?? CLAIM.NONE
	const scene = { system, seed: `${seed}:${index}`, giants, selected, names }
	const inspect = (entity: number) => {
		setSelected(entity)
		if (ENTITIES.isBelt({ system, entity })) view.reset()
		else view.focus(entity)
	}

	return (
		<Shell
			lead={
				<Button variant="plain" aria-label="Galaxy map" title="Back to the galaxy map (Esc)" onClick={onBack}>
					<Icon name="back" />
				</Button>
			}
			title={SYSTEM.name(index)}
			subtitle={NATION.owner(owner)}
			readings={SYSTEM_STATS.overview(system).map((stat) => <StatReadout key={stat.label} stat={stat} side="below" />)}
			rail={
				<>
					{transport}
					<SystemInspector {...scene} onSelect={inspect} />
				</>
			}
			status="Click a body to inspect it, double-click to zoom to it."
			tools={<ViewTools onZoom={view.zoomBy} onFit={view.reset} atFarthest={view.camera.zoom <= 1} atNearest={view.camera.zoom >= TOKENS.system.zoomMax} />}
		>
			<SystemPlot {...scene} layout={layout} view={view} onSelect={setSelected} />
		</Shell>
	)
}
