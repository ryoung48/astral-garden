import type React from "react"
import type { YieldRow } from "@/ui/art/resources/types"
import { TOKENS } from "@/ui/components/tokens"
import "./yield-badge.css"

const { heightPx, radiusPx, iconPx, textPx, grid, stroke } = TOKENS.yields

export const YieldBadge: React.FC<{ row: YieldRow }> = ({ row: { items, width } }) => (
	<g className="yield-badge">
		<rect width={width} height={heightPx} rx={radiusPx} />
		{items.map(({ label, path, color, value, x, center }) => (
			<g key={label}>
				<path d={path} transform={`translate(${x} ${(heightPx - iconPx) / 2}) scale(${iconPx / grid})`} stroke={color} strokeWidth={stroke} />
				<text x={center} y={heightPx / 2} fontSize={textPx}>
					{value}
				</text>
			</g>
		))}
	</g>
)
