import type React from "react"
import type { Stat } from "@/shared/stat/types"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import "./stat-readout.css"

export const StatReadout: React.FC<{ stat: Stat }> = ({ stat }) => (
	<Tooltip inputs={stat.inputs} side="below">
		<button type="button" className="stat-readout">
			<span className="micro">{stat.label}</span>
			<strong>{stat.value}</strong>
		</button>
	</Tooltip>
)
