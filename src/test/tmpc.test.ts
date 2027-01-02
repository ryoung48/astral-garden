import { test } from "vitest"
import { generator } from "@/test/gpu"
import { GENERATOR } from "@/model/system/generator"
import { DECODE } from "@/model/system/generator/decode"
import { SYSTEM } from "@/model/system"
const N = Number(process.env.N ?? 1000), CAPS = process.env.CAPS === "1", FIRST = Number(process.env.FIRST ?? 0)
const off = (a: number, b: number) => a === b || (Number.isNaN(a) && Number.isNaN(b)) ? 0 : Math.abs(a - b) / Math.max(1e-6, Math.abs(a), Math.abs(b))
test("compare", async () => {
	const t = performance.now()
	const g = await generator
	console.log("compile", performance.now() - t)
	const systems = Array.from({ length: N }, (_, i) => ({ system: FIRST + i, capital: CAPS }))
	const t1 = performance.now()
	const batch = await GENERATOR.generate({ generator: g, seed: "12345", systems })
	console.log("gpu", performance.now() - t1)
	const groups: Record<string, { n: number; same: number; why: Record<string, number>; eg: string[] }> = {}
	for (let at = 0; at < N; at++) {
		const want = SYSTEM.generate({ seed: "12345", ...systems[at]! }) as any
		const got = DECODE.system({ batch, at }) as any
		const age = want.stars.age[0]
		const group = CAPS ? "capital" : want.stars.count === 0 ? "rogue" : age < 0.01 && want.stars.mass[0] < 8 ? "protostar" : age < 0.1 ? "primordial" : "ordinary"
		const held = (groups[group] ??= { n: 0, same: 0, why: {}, eg: [] })
		held.n++
		const why = (() => {
			for (const part of ["stars", "bodies", "belts", "moons"]) {
				if (want[part].count !== got[part].count) return `${part}.count ${want[part].count} ${got[part].count}`
				const wrong: string[] = []
				for (const key of Object.keys(got[part])) {
					if (key === "count") continue
					for (let r = 0; r < want[part].count; r++) {
						const a = want[part][key][r], b = got[part][key][r]
						if (off(a, b) > 0.002 && Math.abs(a - b) > 1e-4) { wrong.push(`${part}.${key} [${r}] ${a} ${b}`); break }
					}
				}
				if (wrong.length) return wrong.slice(0, 5).join("; ")
			}
			return ""
		})()
		if (!why) { held.same++; continue }
		const key = why.split(" ")[0]!
		held.why[key] = (held.why[key] ?? 0) + 1
		if (held.eg.length < Number(process.env.EG ?? 4)) held.eg.push(`${systems[at]!.system}: ${why}`)
	}
	console.log(JSON.stringify(groups, null, 1))
}, 100000)
