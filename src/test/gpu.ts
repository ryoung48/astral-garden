import { create, globals } from "webgpu"
import { GENERATOR } from "@/model/system/generator"
import { DECODE } from "@/model/system/generator/decode"
import type { Batch } from "@/model/system/generator/types"
import type { System } from "@/model/system/types"
import { SPAN } from "@/shared/span"

type Wanted = { seed: string; systems: Iterable<number>; homes?: Iterable<number> }

Object.assign(globalThis, globals)
const PART_SIZE = 4096
const gpu = create([])
const generator = _start()

async function _start() {
	return GENERATOR.create(await GENERATOR.device(gpu))
}

async function _each<T>(
	{ seed, systems, homes = [] }: Wanted,
	build: typeof GENERATOR.systems,
	decode: (ref: { batch: Batch; at: number }) => T,
): Promise<T[]> {
	const wanted = Int32Array.from(systems)
	const found: T[] = []
	for (const { first, count } of SPAN.split({ total: wanted.length, size: PART_SIZE })) {
		const batch = await build({ generator: await generator, seed, systems: wanted.slice(first, first + count), homes: Int32Array.from(homes) })
		for (let at = 0; at < count; at++) found.push(decode({ batch, at }))
	}
	return found
}

const batch = async ({ seed, systems, homes = [] }: Wanted): Promise<Batch> =>
	GENERATOR.systems({ generator: await generator, seed, systems: Int32Array.from(systems), homes: Int32Array.from(homes) })
const systems = (wanted: Wanted): Promise<System[]> => _each(wanted, GENERATOR.systems, DECODE.system)
const stars = (wanted: Wanted) => _each(wanted, GENERATOR.stars, DECODE.stars)
const first = (count: number): number[] => Array.from({ length: count }, (_, system) => system)

export const GPU_TEST = { batch, systems, stars, first }
