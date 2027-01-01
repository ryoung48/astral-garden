import type React from "react"
import "./meter.css"

export const Meter: React.FC<{ share: number; color: string }> = ({ share, color }) => (
	<span className="meter">
		<i style={{ width: `${share * 100}%`, background: color }} />
	</span>
)
