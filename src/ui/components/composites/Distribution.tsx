import type React from "react"
import type { Stat } from "@/shared/stat/types"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import "./distribution.css"

type Part = Stat & { share: number; color: string }

export const Distribution: React.FC<{ label: string; parts: Part[] }> = ({ label, parts }) => (
	<fieldset className="distribution" aria-label={`${label} climates`}>
		<small>{label}</small>
		<div>
			{parts.map(({ share, color, ...stat }) => (
				<Tooltip key={stat.label} stat={stat} side="beside-group">
					<button type="button" aria-label={`${stat.label} ${stat.value}`} style={{ flexGrow: share, background: color }} />
				</Tooltip>
			))}
		</div>
	</fieldset>
)
