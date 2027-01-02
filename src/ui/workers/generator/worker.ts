import { GENERATOR } from "@/model/system/generator"
import type { Batch, Generator } from "@/model/system/generator/types"
import { WORKER } from "@/ui/workers/client"
import type { GeneratorParams } from "@/ui/workers/generator/types"

let held: Promise<Generator> | null = null

async function _start(): Promise<Generator> {
	const device = await GENERATOR.device(navigator.gpu)
	device.lost.then(() => {
		held = null
	})
	return GENERATOR.create(device)
}

async function run({ only, ...params }: GeneratorParams): Promise<Batch> {
	held ??= _start()
	const generator = await held
	return only === "stars" ? GENERATOR.stars({ generator, ...params }) : GENERATOR.systems({ generator, ...params })
}

held = _start()
held.catch(() => {
	held = null
})
WORKER.serve({ scope: self as unknown as Worker, run, transfer: ({ systems, bodies, moons, belts }) => [systems, bodies, moons, belts] })
