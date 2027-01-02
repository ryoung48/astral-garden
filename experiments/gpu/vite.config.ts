import path from "node:path"
import { defineConfig } from "vite"

export default defineConfig({
	root: __dirname,
	resolve: { alias: { "@": path.resolve(__dirname, "../../src") } },
	worker: { format: "es" },
	build: { outDir: "dist", lib: { entry: path.resolve(__dirname, "index.ts"), formats: ["es"], fileName: "trial" } },
})
