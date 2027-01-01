import { expect, test } from "vitest"
import { SYSTEM } from "@/model/system"
import { ATLAS } from "@/model/system/atlas"
import type { Rows } from "@/model/system/atlas/types"

const seed = "starreach"
const partSize = 150
const systemCount = 400
const homes = Int32Array.of(7, 310)

const trimmed = (rows: Rows) =>
	Object.fromEntries(Object.entries(rows).map(([name, values]) => [name, typeof values === "number" ? values : values.slice(0, rows.count)]))

test("systems built in separate parts match systems built one at a time", () => {
	const parts = [300, 0, 150].map((first) => ATLAS.part({ seed, first, count: Math.min(partSize, systemCount - first), homes }))
	const atlas = { partSize, parts: [parts[1]!, parts[2]!, parts[0]!] }
	for (let system = 0; system < systemCount; system++) {
		const packed = ATLAS.system({ atlas, system })
		const alone = SYSTEM.generate({ seed, system, capital: homes.includes(system) })
		for (const group of ["stars", "bodies", "belts", "moons"] as const) expect(trimmed(packed[group])).toEqual(trimmed(alone[group]))
	}
})
