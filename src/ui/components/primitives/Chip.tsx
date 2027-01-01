import type React from "react"
import "./chip.css"

type ChipProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className">

export const Chip: React.FC<ChipProps> = (props) => <button type="button" {...props} className="chip" />
