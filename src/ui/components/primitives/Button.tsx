import type React from "react"
import "./button.css"

type ButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
	variant: "plain" | "primary"
}

export const Button: React.FC<ButtonProps> = ({ variant, ...props }) => <button type="button" {...props} className={`button button-${variant}`} />
