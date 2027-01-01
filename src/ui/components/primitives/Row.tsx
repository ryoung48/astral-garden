import type React from "react"
import "./row.css"

type RowProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
	layout: "body" | "claim" | "match" | "nation"
}

export const Row: React.FC<RowProps> = ({ layout, ...props }) => <button type="button" {...props} className={`row row-${layout}`} />
