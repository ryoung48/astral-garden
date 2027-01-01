import { CLAIM } from "@/model/claim"
import type { SimulationCommand, SimulationHandle, SimulationMessage, StartParams } from "@/ui/workers/simulation/types"

function start({ galaxy, seed, onGpu, onSnapshot }: StartParams): SimulationHandle {
	const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })
	const send = (command: SimulationCommand) => worker.postMessage(command)
	const owner = new Int16Array(galaxy.systemCount).fill(CLAIM.NONE)
	const log = new Int32Array(galaxy.systemCount)
	let logged = 0
	let bodies: Uint8Array = new Uint8Array(0)
	worker.onmessage = ({ data }: MessageEvent<SimulationMessage>) => {
		const { gained, gainedBy, bodies: sent, ...changing } = data
		bodies = sent ?? bodies
		for (let i = 0; i < gained.length; i++) {
			owner[gained[i]!] = gainedBy[i]!
			log[logged++] = gained[i]!
		}
		onSnapshot({ ...changing, bodies, owner, log, logged })
	}
	send({ type: "start", galaxy, seed, onGpu })
	return {
		pace: (daysPerSecond) => send({ type: "pace", daysPerSecond }),
		stop: () => worker.terminate(),
	}
}

export const SIMULATION_WORKER = { start }
