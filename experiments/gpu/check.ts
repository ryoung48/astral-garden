import { SYSTEM } from "@/model/system"
import { GENERATOR } from "@/model/system/generator"
import { DECODE } from "@/model/system/generator/decode"
import { PROGRAM } from "@/model/system/generator/program"
import type { Stage } from "@/model/system/generator/types"

async function device() {
	const adapter = (await navigator.gpu.requestAdapter({ powerPreference: "high-performance" }))!
	const { maxStorageBufferBindingSize, maxBufferSize } = adapter.limits
	return adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize, maxBufferSize } })
}
async function compile(d: GPUDevice, salt = Math.random()) {
	const real = PROGRAM.source
	PROGRAM.source = (stage: Stage) => real(stage).replace("const BIG: f32 = 1e30;", `const BIG: f32 = ${(1e30 * (1 + salt * 0.01)).toExponential(6)};`)
	const times: Record<string, number> = {}
	const make = d.createComputePipelineAsync.bind(d)
	const start = performance.now()
	d.createComputePipelineAsync = async (x) => { const p = await make(x); times[x.compute.entryPoint!] = performance.now() - start; return p }
	const generator = await GENERATOR.create(d)
	PROGRAM.source = real
	return { generator, times }
}
const off = (a: number, b: number) => (a === b ? 0 : Math.abs(a - b) / Math.max(1e-6, Math.abs(a), Math.abs(b)))
function differs(want: any, got: any) {
	for (const part of ["stars", "bodies", "belts", "moons"]) {
		if (want[part].count !== got[part].count) return `${part}.count`
		for (const key of Object.keys(got[part])) {
			if (key === "count") continue
			for (let r = 0; r < want[part].count; r++) if (off(want[part][key][r], got[part][key][r]) > 0.002 && Math.abs(want[part][key][r] - got[part][key][r]) > 1e-4) return `${part}.${key}`
		}
	}
	return ""
}
async function compare(generator: any, n: number, capital: boolean, first = 0) {
	const why: Record<string, number> = {}
	let same = 0
	const systems = Array.from({ length: n }, (_, i) => ({ system: first + i, capital }))
	const batch = await GENERATOR.generate({ generator, seed: "12345", systems })
	systems.forEach((s, at) => {
		const w = differs(SYSTEM.generate({ seed: "12345", ...s }), DECODE.system({ batch, at }))
		if (w) why[w] = (why[w] ?? 0) + 1
		else same++
	})
	return { n, same, why }
}
async function time(generator: any, total: number, size: number, every = 50) {
	const t = performance.now()
	let bytes = 0
	for (let first = 0; first < total; first += size) {
		const b = await GENERATOR.generate({ generator, seed: "12345", systems: Array.from({ length: Math.min(size, total - first) }, (_, i) => ({ system: first + i, capital: every > 0 && (first + i) % every === 0 })) })
		bytes += b.systems.byteLength + b.bodies.byteLength + b.moons.byteLength + b.belts.byteLength
	}
	return { total, size, ms: performance.now() - t, mb: bytes / 1e6 }
}
;(globalThis as any).CHECK = { device, compile, compare, time, GENERATOR, DECODE }
