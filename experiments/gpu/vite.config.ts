import path from "node:path"
import { defineConfig, type Plugin } from "vite"

const EVEN = process.env.EVEN === "1"
const SWAPS: [file: string, from: string, to: string][] = [
	["model/system/moons/index.ts", "if (to <= from) continue", "if (to < from - 0.001) continue"],
	["model/system/bodies/index.ts", "axis < regions.innermost[region]! || axis > regions.outermost[region]!", "axis < regions.innermost[region]! * 0.99999 || axis > regions.outermost[region]! * 1.00001"],
	["model/system/slots/index.ts", "direction * (number - limit) > 0", "direction * (number - limit) > 0.00002"],
	["model/planet/index.ts", "(beyond <= 0 ? 1 : -1 - Math.floor(beyond))", "(beyond <= 0.00002 ? 1 : -1 - Math.floor(beyond + 0.00002))"],
	["model/system/belts/index.ts", "beyond < 0 ? -4 : beyond > 2 ?", "beyond < -0.00002 ? -4 : beyond > 2.00002 ?"],
	["model/planet/index.ts", "Math.floor(diameter * 97 + mass * 1e6)", "Math.floor(diameter + mass * 0)"],
]
const even = (): Plugin => ({
	name: "even",
	enforce: "pre",
	transform(code, id) {
		return SWAPS.filter(([file]) => EVEN && id.endsWith(file)).reduce((held, [file, from, to]) => {
			if (!held.includes(from)) throw new Error(`nothing to swap in ${file}`)
			return held.replace(from, to)
		}, code)
	},
})

export default defineConfig({
	root: __dirname,
	define: { __EVEN__: String(EVEN) },
	plugins: [even()],
	resolve: { alias: { "@": path.resolve(__dirname, "../../src") } },
	worker: { format: "es", plugins: () => [even()] },
	build: { emptyOutDir: false, outDir: "dist", lib: { entry: path.resolve(__dirname, "index.ts"), formats: ["es"], fileName: EVEN ? "even" : "trial" } },
})
