import type React from "react"
import { useEffect, useRef } from "react"
import { GALAXY_STATS } from "@/model/galaxy/stats"
import { WORLD_STATS } from "@/model/world/stats"
import { StatReadout } from "@/ui/components/composites/StatReadout"
import { Button } from "@/ui/components/primitives/Button"
import { Sky } from "@/ui/components/primitives/Sky"
import { NationPanel } from "@/ui/map/nation-panel/NationPanel"
import { SCENE } from "@/ui/map/scene"
import type { SceneHandle } from "@/ui/map/scene/types"
import type { GalaxyMapProps } from "@/ui/map/types"
import { SHAPE_LABELS } from "@/ui/start/labels"
import { SPEEDS, useSimulation } from "@/ui/useSimulation"
import "./map.css"

export const GalaxyMap: React.FC<GalaxyMapProps> = ({ galaxy, params, onBack }) => {
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const sceneRef = useRef<SceneHandle | null>(null)
	const { snapshot, speed, paused, run, toggle } = useSimulation({ galaxy, seed: params.seed })

	useEffect(() => {
		const scene = SCENE.create({ canvas: canvasRef.current!, galaxy, seed: params.seed })
		sceneRef.current = scene
		return scene.dispose
	}, [galaxy, params.seed])

	useEffect(() => {
		if (snapshot) sceneRef.current?.update(snapshot)
	}, [snapshot])

	useEffect(() => {
		const leave = (event: KeyboardEvent) => {
			if (event.key === "Escape") onBack()
			if (event.key === " " && !(event.target instanceof HTMLButtonElement)) {
				event.preventDefault()
				toggle()
			}
		}
		window.addEventListener("keydown", leave)
		return () => window.removeEventListener("keydown", leave)
	}, [onBack, toggle])

	return (
		<main className="map">
			<Sky />
			<canvas ref={canvasRef} aria-label="Galaxy map. Drag to pan, scroll to zoom." />
			<header>
				<div>
					<p className="micro">Seed {params.seed}</p>
					<h1>{SHAPE_LABELS[params.shape]}</h1>
				</div>
				{[...(snapshot ? [WORLD_STATS.date(snapshot), WORLD_STATS.claimed(snapshot)] : []), ...GALAXY_STATS.galaxy({ galaxy, ...params })].map((stat) => (
					<StatReadout key={stat.label} stat={stat} />
				))}
			</header>
			{snapshot && <NationPanel snapshot={snapshot} />}
			<nav>
				<Button variant="plain" aria-pressed={paused} onClick={toggle}>
					{paused ? "Resume (Space)" : "Pause (Space)"}
				</Button>
				{SPEEDS.map((option, index) => (
					<Button key={option.label} variant="plain" aria-pressed={!paused && speed === index} onClick={() => run(index)}>
						{option.label}
					</Button>
				))}
				<Button variant="plain" onClick={onBack}>
					← New galaxy (Esc)
				</Button>
				<Button variant="plain" onClick={() => sceneRef.current?.resetCamera()}>
					Reset view
				</Button>
			</nav>
		</main>
	)
}
