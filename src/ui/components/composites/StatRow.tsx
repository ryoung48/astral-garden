import type React from "react"
import type { Stat } from "@/shared/stat/types"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import "./stat-row.css"

export const StatRow: React.FC<{ stat: Stat }> = ({ stat }) => (
	<Tooltip inputs={stat.inputs} side="left">
		<button type="button" className="stat-row">
			<span className="micro">{stat.label}</span>
			<strong>{stat.value}</strong>
		</button>
	</Tooltip>
)
