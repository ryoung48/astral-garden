import type { Frontier, GrowParams, PartitionParams, PopParams, PushParams } from "@/model/galaxy/hyperlanes/partitions/types"
import { SIZES } from "@/model/galaxy/sizes"

const NONE = -1

function _push({ frontier, partition, system }: PushParams): void {
	const slot = frontier.used++
	const last = frontier.tail[partition]!
	frontier.value[slot] = system
	frontier.previous[slot] = last
	frontier.next[slot] = NONE
	if (last === NONE) frontier.head[partition] = slot
	else frontier.next[last] = slot
	frontier.tail[partition] = slot
}

function _pop({ frontier, partition, oldest }: PopParams): number {
	const slot = oldest ? frontier.head[partition]! : frontier.tail[partition]!
	if (slot === NONE) return NONE
	const rest = oldest ? frontier.next[slot]! : frontier.previous[slot]!
	if (rest === NONE) {
		frontier.head[partition] = NONE
		frontier.tail[partition] = NONE
	} else if (oldest) {
		frontier.head[partition] = rest
		frontier.previous[rest] = NONE
	} else {
		frontier.tail[partition] = rest
		frontier.next[rest] = NONE
	}
	return frontier.value[slot]!
}

function _grow({ frontier, partition, oldest, neighbors, partitionOf }: GrowParams): boolean {
	for (let system = _pop({ frontier, partition, oldest }); system !== NONE; system = _pop({ frontier, partition, oldest })) {
		if (partitionOf[system] !== NONE) continue
		partitionOf[system] = partition
		for (let i = neighbors.offset[system]!; i < neighbors.offset[system + 1]!; i++) {
			const next = neighbors.list[i]!
			if (partitionOf[next] === NONE) _push({ frontier, partition, system: next })
		}
		return true
	}
	return false
}

function build({ size, homes, neighbors, rng }: PartitionParams): Int32Array {
	const systemCount = neighbors.offset.length - 1
	const capacity = neighbors.list.length + systemCount + homes.length
	const frontier: Frontier = {
		value: new Int32Array(capacity),
		previous: new Int32Array(capacity),
		next: new Int32Array(capacity),
		head: new Int32Array(systemCount + homes.length).fill(NONE),
		tail: new Int32Array(systemCount + homes.length).fill(NONE),
		used: 0,
	}
	const partitionOf = new Int32Array(systemCount).fill(NONE)

	const target = homes.map(() => rng.randint({ min: SIZES.HOME_MIN_SYSTEMS[size]!, max: SIZES.HOME_MAX_SYSTEMS[size]! }))
	const grown = new Int32Array(homes.length)
	homes.forEach((system, partition) => {
		_push({ frontier, partition, system })
	})
	let active = true
	while (active) {
		active = false
		for (let partition = 0; partition < homes.length; partition++) {
			if (grown[partition]! >= target[partition]! || !_grow({ frontier, partition, oldest: true, neighbors, partitionOf })) continue
			grown[partition]!++
			active = true
		}
	}

	let partition = homes.length
	for (const seed of rng.shuffle(Int32Array.from(partitionOf.keys()))) {
		if (partitionOf[seed] !== NONE) continue
		const limit = rng.randint({ min: SIZES.OPEN_MIN_SYSTEMS[size]!, max: SIZES.OPEN_MAX_SYSTEMS[size]! })
		_push({ frontier, partition, system: seed })
		for (let count = 0; count < limit; count++) if (!_grow({ frontier, partition, oldest: false, neighbors, partitionOf })) break
		partition++
	}
	return partitionOf
}

export const PARTITIONS = { build }
