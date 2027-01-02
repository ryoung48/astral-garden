import path from "node:path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
	worker: { format: "es" },
	test: { globalSetup: "./src/test/driver/index.ts", testTimeout: 30_000 },
	plugins: [react()],
	resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
})
