import type React from "react"
import "./field.css"

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "className" | "onChange"> & {
	lead: React.ReactNode
	value: string
	onText: (text: string) => void
	children?: React.ReactNode
}

export const Field: React.FC<FieldProps> = ({ lead, onText, children, ...props }) => (
	<div className="field">
		{lead}
		<input {...props} onChange={(event) => onText(event.target.value)} autoComplete="off" spellCheck={false} />
		{children}
	</div>
)
