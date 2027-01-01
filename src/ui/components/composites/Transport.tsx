import type React from "react"
import { Button } from "@/ui/components/primitives/Button"
import { Icon } from "@/ui/components/primitives/Icon"
import { SPEEDS, type useSimulation } from "@/ui/useSimulation"
import "./transport.css"

type TransportProps = Pick<ReturnType<typeof useSimulation>, "speed" | "paused" | "run" | "toggle">

export const Transport: React.FC<TransportProps> = ({ speed, paused, run, toggle }) => (
	<fieldset className="transport" aria-label="Simulation speed">
		<Button variant="plain" aria-label={paused ? "Resume" : "Pause"} title={paused ? "Resume (Space)" : "Pause (Space)"} aria-pressed={paused} onClick={toggle}>
			<Icon name={paused ? "play" : "pause"} />
		</Button>
		{SPEEDS.map(({ label }, index) => (
			<Button key={label} variant="plain" title={`Run at ${label} (${index + 1})`} aria-pressed={!paused && speed === index} onClick={() => run(index)}>
				{label}
			</Button>
		))}
	</fieldset>
)
