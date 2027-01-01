import type React from "react"
import "./section-head.css"

export const SectionHead: React.FC<{ id?: string; title: string; note?: string }> = ({ id, title, note }) => (
	<div className="section-head">
		<h2 id={id}>{title}</h2>
		{note && <small>{note}</small>}
	</div>
)
