import type { CreateParams, Snapshot } from "@/model/world/types"

export type SimulationCommand = ({ type: "start"; onGpu: boolean } & CreateParams) | { type: "pace"; daysPerSecond: number }

export type SimulationMessage = Pick<Snapshot, "day" | "held" | "target" | "source" | "began"> & {
	bodies: Uint8Array | null
	gained: Int32Array
	gainedBy: Int16Array
}

export type SimulationHandle = { pace: (daysPerSecond: number) => void; stop: () => void }

export type StartParams = CreateParams & { onGpu: boolean; onSnapshot: (snapshot: Snapshot) => void }
