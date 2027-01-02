import path from "node:path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
	worker: { format: "es" },
	// Files share one set of loaded modules, so systems built by one test file are ready for the next.
	test: { isolate: false, pool: "threads" },
	plugins: [react()],
	resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
})
