import type React from "react"
import { useMemo, useState } from "react"
import { CLAIM } from "@/model/claim"
import { NATION } from "@/model/nation"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import { StatReadout } from "@/ui/components/composites/StatReadout"
import { LAYOUT } from "@/ui/system/layout"
import { SystemInspector } from "@/ui/system/SystemInspector"
import { SystemPlot } from "@/ui/system/SystemPlot"
import type { SystemScreenProps } from "@/ui/system/types"
import { useCamera } from "@/ui/system/useCamera"
import { useSurfaces } from "@/ui/system/useSurfaces"
import "./system.css"

export const SystemScreen: React.FC<SystemScreenProps> = ({ seed, system: index, snapshot }) => {
	const system = useMemo(() => SYSTEM.generate({ seed, system: index }), [seed, index])
	const layout = useMemo(() => LAYOUT.build({ system, index }), [system, index])
	const names = useMemo(() => Array.from({ length: layout.count }, (_, entity) => ENTITIES.name({ system, entity })), [system, layout])
	const [selected, setSelected] = useState(0)
	const view = useCamera(layout)
	const surfaces = useSurfaces({ system, layout })
	const owner = snapshot?.owner[index] ?? CLAIM.NONE
	const scene = { system, seed: `${seed}:${index}`, surfaces, selected, names }
	const inspect = (entity: number) => {
		setSelected(entity)
		if (ENTITIES.isBelt({ system, entity })) view.reset()
		else view.focus(entity)
	}

	return (
		<section className="system" aria-label={`System ${index + 1}`}>
			<SystemPlot {...scene} layout={layout} view={view} onSelect={setSelected} />
			<header>
				<div>
					<p className="micro">{owner === CLAIM.NONE ? "Unclaimed" : NATION.name(owner)}</p>
					<h1>System {index + 1}</h1>
				</div>
				{SYSTEM_STATS.overview(system).map((stat) => (
					<StatReadout key={stat.label} stat={stat} />
				))}
			</header>
			<SystemInspector {...scene} onSelect={inspect} />
		</section>
	)
}
