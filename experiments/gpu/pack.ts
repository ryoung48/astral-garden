import { HABITABILITY } from "@/model/habitability"
import { PLANET } from "@/model/planet"
import { SYSTEM } from "@/model/system"
import { ROOM } from "@/model/system/room"
import { SURVEY } from "@/model/system/survey"
import type { Generated } from "@/model/system/types"

export type Job = { seed: string; systems: Uint32Array; homes: Int32Array }
export type Packed = { systems: Uint32Array; offset: Uint32Array; rows: Uint32Array }

const bits = new Uint32Array(1)
const float = new Float32Array(bits.buffer)
const bitsOf = (value: number) => {
	float[0] = value
	return bits[0]!
}

export function pack({ seed, systems, homes }: Job): Packed {
	const capitals = new Set(homes)
	const offset = new Uint32Array(systems.length + 1)
	let rows = new Uint32Array(3 * 64 * (systems.length + 4))
	const room = ROOM.create()
	let row = 0
	for (let at = 0; at < systems.length; at++) {
		const system: Generated = SYSTEM.generate({ room, seed, system: systems[at]!, capital: capitals.has(systems[at]!) })
		const { stars, bodies, moons, belts } = system
		if ((row + bodies.count + moons.count) * 3 > rows.length) {
			const longer = new Uint32Array(rows.length * 2)
			longer.set(rows)
			rows = longer
		}
		const write = (worlds: typeof bodies | typeof moons, index: number, entity: number, moon: number) => {
			const score = HABITABILITY.score(SURVEY.setting({ system, entity }))
			rows[row * 3] =
				worlds.kind[index]! |
				(worlds.type[index]! << 3) |
				(worlds.size[index]! << 8) |
				(worlds.material[index]! << 13) |
				(worlds.air[index]! << 16) |
				(worlds.thickness[index]! << 19) |
				(worlds.lock[index]! << 23) |
				(worlds.life[index]! << 26) |
				(moon << 30)
			rows[row * 3 + 1] =
				worlds.liquid[index]! | (worlds.chemistry[index]! << 4) | (worlds.hazards[index]! << 7) | (worlds.ecology[index]! << 15) | (worlds.oddity[index]! << 18) | (score << 21)
			rows[row * 3 + 2] = bitsOf(worlds.kelvin[index]!)
			row++
		}
		let moon = 0
		let belt = 0
		for (let body = 0; body < bodies.count; body++) {
			if (bodies.kind[body] === PLANET.BELT) {
				rows[row * 3] = (belts.metal[belt]! << 3) | (belts.stone[belt]! << 10) | (belts.carbon[belt]! << 17) | (belts.ice[belt]! << 24)
				rows[row * 3 + 1] = belts.bulk[belt]! | (belts.richness[belt]! << 8)
				row++
				belt++
				continue
			}
			write(bodies, body, stars.count + body, 0)
			for (; moon < moons.count && moons.body[moon] === body; moon++) write(moons, moon, stars.count + bodies.count + moon, 1)
		}
		offset[at + 1] = row
	}
	return { systems, offset, rows: rows.slice(0, row * 3) }
}
