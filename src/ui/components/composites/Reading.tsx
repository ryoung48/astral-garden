import type React from "react"
import "./reading.css"

export const Reading: React.FC<{ label: string; value: string }> = ({ label, value }) => (
	<div className="reading">
		<small>{label}</small>
		<strong>{value}</strong>
	</div>
)
