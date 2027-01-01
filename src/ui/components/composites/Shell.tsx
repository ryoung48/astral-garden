import type React from "react"
import { Sky } from "@/ui/components/primitives/Sky"
import "./shell.css"

type ShellProps = {
	lead: React.ReactNode
	frame?: React.Ref<HTMLDivElement>
	title: string
	subtitle: React.ReactNode
	readings?: React.ReactNode
	rail: React.ReactNode
	transport?: React.ReactNode
	status: React.ReactNode
	tools: React.ReactNode
	covered?: boolean
	children: React.ReactNode
}

export const Shell: React.FC<ShellProps> = ({ lead, frame, title, subtitle, readings, rail, transport, status, tools, covered = false, children }) => (
	<main className="shell" data-covered={covered || undefined}>
		<div className="shell-stage">
			<Sky />
			{children}
		</div>
		<div className="shell-frame" ref={frame} />
		<header className="shell-title panel">
			{lead}
			<div>
				<h1>{title}</h1>
				<small>{subtitle}</small>
			</div>
		</header>
		{readings && (
			<section className="shell-readings panel" aria-label="Readings">
				{readings}
			</section>
		)}
		<div className="shell-rail panel">{rail}</div>
		<footer className="shell-dock">
			{transport && <div className="panel">{transport}</div>}
			<p aria-live="polite">{status}</p>
			<div className="panel">{tools}</div>
		</footer>
	</main>
)
