import React, { useId } from "react"
import type { StatInput } from "@/shared/stat/types"
import "./tooltip.css"

type TooltipProps = {
	inputs: StatInput[]
	side: "above" | "below" | "left"
	children: React.ReactElement<{ "aria-describedby": string }>
}

export const Tooltip: React.FC<TooltipProps> = ({ inputs, side, children }) => {
	const id = useId()
	return (
		<span className={`tooltip tooltip-${side}`}>
			{React.cloneElement(children, { "aria-describedby": id })}
			<span role="tooltip" id={id}>
				<dl>
					{inputs.map((input) => (
						<div key={input.label}>
							<dt>{input.label}</dt>
							<dd>{input.value}</dd>
						</div>
					))}
				</dl>
			</span>
		</span>
	)
}
