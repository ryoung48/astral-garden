import type React from "react"
import type { Stat } from "@/shared/stat/types"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import "./reading.css"

export const StatReadout: React.FC<{ stat: Stat; side: "below" | "beside" }> = ({ stat, side }) => (
	<Tooltip inputs={stat.inputs} side={side}>
		<button type="button" className="reading">
			<small>{stat.label}</small>
			<strong>{stat.value}</strong>
		</button>
	</Tooltip>
)
