import type React from "react"
import { Sky } from "@/ui/components/primitives/Sky"
import "./shell.css"

type ShellProps = {
	lead: React.ReactNode
	title: string
	subtitle: React.ReactNode
	readings: React.ReactNode
	rail: React.ReactNode
	status: React.ReactNode
	tools: React.ReactNode
	covered?: boolean
	children: React.ReactNode
}

export const Shell: React.FC<ShellProps> = ({ lead, title, subtitle, readings, rail, status, tools, covered = false, children }) => (
	<main className="shell" data-covered={covered || undefined}>
		<header className="shell-title">
			{lead}
			<div>
				<h1>{title}</h1>
				<small>{subtitle}</small>
			</div>
		</header>
		<section className="shell-readings" aria-label="Readings">
			{readings}
		</section>
		<div className="shell-rail">{rail}</div>
		<div className="shell-view">
			<Sky />
			{children}
		</div>
		<footer className="shell-status">
			<small aria-live="polite">{status}</small>
			<div>{tools}</div>
		</footer>
	</main>
)
