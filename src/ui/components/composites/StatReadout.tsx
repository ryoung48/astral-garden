import type React from "react"
import type { Stat } from "@/shared/stat/types"
import { Swatch } from "@/ui/components/primitives/Swatch"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import { STAT_COLOR } from "@/ui/components/stat-color"
import "./reading.css"

export const StatReadout: React.FC<{ stat: Stat; side: "below" | "beside" }> = ({ stat, side }) => (
	<Tooltip stat={stat} side={side}>
		<button type="button" className="reading">
			<small>{stat.label}</small>
			<strong>
				{stat.tint && <Swatch color={STAT_COLOR.css(stat.tint)} shape="square" />}
				{stat.value}
			</strong>
		</button>
	</Tooltip>
)
