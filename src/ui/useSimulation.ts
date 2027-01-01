import { useCallback, useEffect, useRef, useState } from "react"
import type { Snapshot } from "@/model/world/types"
import { SIMULATION_WORKER } from "@/ui/workers/simulation"
import type { SimulationHandle, StartParams } from "@/ui/workers/simulation/types"

export const SPEEDS = [
	{ label: "1×", daysPerSecond: 30 },
	{ label: "3×", daysPerSecond: 90 },
	{ label: "12×", daysPerSecond: 360 },
	{ label: "48×", daysPerSecond: 1440 },
	{ label: "192×", daysPerSecond: 5760 },
	{ label: "768×", daysPerSecond: 23_040 },
	{ label: "3072×", daysPerSecond: 92_160 },
]

export function useSimulation({ galaxy, seed }: Omit<StartParams, "onSnapshot" | "onGpu">) {
	const handle = useRef<SimulationHandle | null>(null)
	const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
	const [speed, setSpeed] = useState(0)
	const [paused, setPaused] = useState(false)
	const daysPerSecond = paused ? 0 : SPEEDS[speed]!.daysPerSecond

	useEffect(() => {
		const simulation = SIMULATION_WORKER.start({ galaxy, seed, onGpu: new URLSearchParams(location.search).get("claims") === "gpu", onSnapshot: setSnapshot })
		handle.current = simulation
		return simulation.stop
	}, [galaxy, seed])

	useEffect(() => handle.current?.pace(daysPerSecond), [daysPerSecond])

	const run = useCallback((next: number) => {
		setSpeed(next)
		setPaused(false)
	}, [])
	const toggle = useCallback(() => setPaused((held) => !held), [])

	return { snapshot, speed, paused, run, toggle }
}
