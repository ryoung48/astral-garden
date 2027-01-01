import type React from "react"
import "./swatch.css"

export const Swatch: React.FC<{ color: string; shape: "area" | "body" }> = ({ color, shape }) => (
	<i className={`swatch swatch-${shape}`} style={{ background: color }} />
)
