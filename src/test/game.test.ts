import { existsSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { type Browser, chromium } from "playwright-core"
import { build, type PreviewServer, preview } from "vite"
import { afterAll, expect, test } from "vitest"

const CLOUD_BROWSER = "/opt/pw-browsers/chromium"
const SLOWEST_MS = 60_000

const outDir = mkdtempSync(path.join(tmpdir(), "astral-garden-"))
let server: PreviewServer | undefined
let browser: Browser | undefined

afterAll(async () => {
	await browser?.close()
	await server?.close()
	rmSync(outDir, { recursive: true })
})

test("the built game starts, searches and opens a system", { timeout: SLOWEST_MS }, async () => {
	await build({ logLevel: "error", build: { outDir, reportCompressedSize: false } })
	server = await preview({ logLevel: "error", build: { outDir }, preview: { port: 0 } })
	const installed = existsSync(CLOUD_BROWSER) ? { executablePath: CLOUD_BROWSER } : { channel: "chrome" }
	browser = await chromium.launch({ ...installed, args: ["--enable-unsafe-swiftshader"] })
	const page = await browser.newPage({ viewport: { width: 1000, height: 600 } })
	const errors: string[] = []
	page.on("pageerror", ({ message }) => errors.push(message))
	page.on("console", (line) => line.type() === "error" && errors.push(line.text()))

	await page.goto(server.resolvedUrls!.local[0]!)
	await page.waitForLoadState("networkidle")
	expect(errors).toEqual([])
	await page.getByRole("button", { name: "Start simulation" }).click()
	await page.getByRole("button", { name: "Search" }).click()
	await page.getByRole("button", { name: /^Garden world/ }).click()
	await page.getByRole("button", { name: /^Show \d+ systems?$/ }).click()
	await page
		.getByRole("button", { name: /^Open / })
		.first()
		.click()
	await page.getByText("Click a body for details").waitFor()
	expect(errors).toEqual([])
})
