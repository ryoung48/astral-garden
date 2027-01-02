import type React from "react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { GALAXY_STATS } from "@/model/galaxy/stats"
import { NAMING } from "@/model/naming"
import { STAR } from "@/model/star"
import { WORLD_STATS } from "@/model/world/stats"
import { Shell } from "@/ui/components/composites/Shell"
import { StatReadout } from "@/ui/components/composites/StatReadout"
import { Transport } from "@/ui/components/composites/Transport"
import { ViewTools } from "@/ui/components/composites/ViewTools"
import { Button } from "@/ui/components/primitives/Button"
import { Icon } from "@/ui/components/primitives/Icon"
import { SCENE } from "@/ui/map/scene"
import type { SceneHandle } from "@/ui/map/scene/types"
import type { Visit } from "@/ui/map/search/types"
import { useSearch } from "@/ui/map/search/useSearch"
import type { GalaxyMapProps } from "@/ui/map/types"
import { WorldRail } from "@/ui/map/world-rail/WorldRail"
import { shapeTitle } from "@/ui/start/labels"
import { SystemScreen } from "@/ui/system/SystemScreen"
import { SPEEDS, useSimulation } from "@/ui/useSimulation"
import { SURFACES_WORKER } from "@/ui/workers/surfaces"
import "./map.css"

export const GalaxyMap: React.FC<GalaxyMapProps> = ({ galaxy, params, onBack }) => {
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const yieldsRef = useRef<HTMLCanvasElement>(null)
	const namesRef = useRef<HTMLCanvasElement>(null)
	const frameRef = useRef<HTMLDivElement>(null)
	const sceneRef = useRef<SceneHandle | null>(null)
	const [visit, setVisit] = useState<Visit | null>(null)
	const system = visit?.system ?? null
	const [hovered, setHovered] = useState<number | null>(null)
	const naming = useMemo(() => NAMING.create({ galaxy, seed: params.seed }), [galaxy, params.seed])
	const leaveSystem = useCallback(() => setVisit(null), [])
	const search = useSearch({ galaxy, seed: params.seed })
	const marked = search.active && search.found ? search.found.systems : null
	const { snapshot, speed, paused, run, toggle } = useSimulation({ galaxy, seed: params.seed })
	const transport = <Transport speed={speed} paused={paused} run={run} toggle={toggle} />

	useEffect(() => {
		const scene = SCENE.create({
			canvas: canvasRef.current!,
			yields: yieldsRef.current!,
			names: namesRef.current!,
			frame: frameRef.current!,
			galaxy,
			seed: params.seed,
			nations: naming.nations,
			onPick: (picked) => setVisit({ system: picked, entity: STAR.PRIMARY }),
			onHover: setHovered,
			onReady: SURFACES_WORKER.prepare,
		})
		sceneRef.current = scene
		return scene.dispose
	}, [galaxy, params.seed, naming])

	useEffect(() => {
		if (snapshot && system === null) sceneRef.current?.update(snapshot)
	}, [snapshot, system])

	useEffect(() => sceneRef.current?.mark(marked), [marked])

	useEffect(() => {
		const press = (event: KeyboardEvent) => {
			if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement) return
			if (event.key === "Escape") {
				if (system === null) sceneRef.current?.fit()
				else leaveSystem()
			}
			if (event.key === " " && !(event.target instanceof HTMLButtonElement)) {
				event.preventDefault()
				toggle()
			}
			const chosen = Number(event.key) - 1
			if (SPEEDS[chosen]) run(chosen)
		}
		const keepKeyboardFocus = (event: MouseEvent) => {
			if ((event.target as Element).closest("button")) event.preventDefault()
		}
		window.addEventListener("keydown", press)
		window.addEventListener("mousedown", keepKeyboardFocus)
		return () => {
			window.removeEventListener("keydown", press)
			window.removeEventListener("mousedown", keepKeyboardFocus)
		}
	}, [system, leaveSystem, run, toggle])

	const stats = [...(snapshot ? [WORLD_STATS.date(snapshot), WORLD_STATS.claimed(snapshot)] : []), ...GALAXY_STATS.galaxy({ galaxy, ...params })]
	return (
		<>
			<Shell
				frame={frameRef}
				covered={system !== null}
				lead={
					<Button variant="plain" aria-label="New galaxy" title="Leave this galaxy and set up a new one" onClick={onBack}>
						<Icon name="back" />
					</Button>
				}
				title={shapeTitle(params.shape)}
				subtitle={`Seed ${params.seed}`}
				readings={stats.map((stat) => <StatReadout key={stat.label} stat={stat} side="below" />)}
				rail={
					snapshot && (
						<WorldRail
							search={search}
							seed={params.seed}
							homes={galaxy.homes}
							naming={naming}
							snapshot={snapshot}
							onLocate={(chosen) => sceneRef.current?.focus(chosen)}
							onOpen={setVisit}
						/>
					)
				}
				transport={transport}
				status={
					hovered === null || !snapshot
						? "Click a star to open its system"
						: `${NAMING.system({ naming, snapshot, system: hovered })}, ${NAMING.owner({ naming, snapshot, system: hovered })}`
				}
				tools={<ViewTools onZoom={(direction) => sceneRef.current?.zoomBy(direction)} onFit={() => sceneRef.current?.fit()} />}
			>
				<canvas ref={canvasRef} className="map-canvas" aria-label="Galaxy map. Drag to pan, scroll to zoom, click a star to open its system." />
				<canvas ref={namesRef} className="map-names" aria-label="The name of each nation, over its territory." />
				<canvas ref={yieldsRef} className="map-yields" aria-label="What each system offers, under its star." />
			</Shell>
			{visit && (
				<SystemScreen
					key={visit.system}
					seed={params.seed}
					system={visit.system}
					entity={visit.entity}
					capital={galaxy.homes.includes(visit.system)}
					naming={naming}
					snapshot={snapshot}
					transport={transport}
					onBack={leaveSystem}
				/>
			)}
		</>
	)
}
