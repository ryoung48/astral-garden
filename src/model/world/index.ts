import { CLAIM } from "@/model/claim"
import type { AdvanceParams, CreateParams, GainParams, LatestParams, NationRef, Snapshot, World } from "@/model/world/types"
import { RANDOM } from "@/shared/random"

const BODY_SEED_OFFSET = 7919
const DUE_SLOTS = CLAIM.totalDays(CLAIM.MAX_BODIES) + 1

function _gain({ world, nation, system }: GainParams): void {
	world.owner[system] = nation
	world.reserved[system] = 0
	world.order[system] = world.held[nation]!++
	world.log[world.logged++] = system
	world.borderNext[system] = world.borderHead[nation]!
	world.borderHead[nation] = system
}

function _claimNext({ world, nation }: NationRef): void {
	const { galaxy, owner, reserved, borderHead, borderNext } = world
	const { target, source } = CLAIM.target({ galaxy, owner, reserved, borderHead, borderNext, nation })
	world.target[nation] = target
	world.source[nation] = source
	world.began[nation] = world.day
	if (target === CLAIM.NONE) return
	reserved[target] = 1
	const slot = (world.day + CLAIM.totalDays(world.bodies[target]!)) % DUE_SLOTS
	world.dueNext[nation] = world.dueHead[slot]!
	world.dueHead[slot] = nation
}

function create({ galaxy, seed }: CreateParams): World {
	const rng = RANDOM.create(RANDOM.seedToNumber(seed) + BODY_SEED_OFFSET)
	const nationCount = galaxy.homes.length
	const world: World = {
		galaxy,
		day: 0,
		bodies: Uint8Array.from({ length: galaxy.systemCount }, () => rng.randint({ min: CLAIM.MIN_BODIES, max: CLAIM.MAX_BODIES })),
		owner: new Int16Array(galaxy.systemCount).fill(CLAIM.NONE),
		reserved: new Uint8Array(galaxy.systemCount),
		log: new Int32Array(galaxy.systemCount),
		logged: 0,
		held: new Uint32Array(nationCount),
		order: new Uint32Array(galaxy.systemCount),
		target: new Int32Array(nationCount),
		source: new Int32Array(nationCount),
		began: new Int32Array(nationCount),
		borderHead: new Int32Array(nationCount).fill(CLAIM.NONE),
		borderNext: new Int32Array(galaxy.systemCount),
		dueHead: new Int32Array(DUE_SLOTS).fill(CLAIM.NONE),
		dueNext: new Int32Array(nationCount),
		due: new Int32Array(nationCount),
	}
	for (let nation = 0; nation < nationCount; nation++) _gain({ world, nation, system: galaxy.homes[nation]! })
	for (let nation = 0; nation < nationCount; nation++) _claimNext({ world, nation })
	return world
}

function advance({ world, days }: AdvanceParams): void {
	const { dueHead, dueNext, due } = world
	for (let step = 0; step < days; step++) {
		const slot = ++world.day % DUE_SLOTS
		let count = 0
		for (let nation = dueHead[slot]!; nation !== CLAIM.NONE; nation = dueNext[nation]!) due[count++] = nation
		if (count === 0) continue
		dueHead[slot] = CLAIM.NONE
		for (const nation of due.subarray(0, count).sort()) {
			_gain({ world, nation, system: world.target[nation]! })
			_claimNext({ world, nation })
		}
	}
}

function claimCount({ logged, held }: Snapshot): number {
	return logged - held.length
}

function latestClaim({ snapshot: { log, logged }, back }: LatestParams): number {
	return log[logged - 1 - back]!
}

export const WORLD = { create, advance, claimCount, latestClaim }
