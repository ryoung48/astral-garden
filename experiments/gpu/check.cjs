const { chromium } = require("playwright")
const fs = require("node:fs")
const http = require("node:http")
const count = Number(process.argv[2] ?? 200)
;(async () => {
	const server = http.createServer((req, res) => {
		res.setHeader("content-type", req.url.endsWith(".js") ? "text/javascript" : "text/html")
		res.end(req.url.endsWith(".js") ? fs.readFileSync(`${__dirname}/dist/trial.js`) : "<title>t</title>")
	}).listen(0)
	const browser = await chromium.launch({ args: ["--enable-unsafe-webgpu", "--use-webgpu-adapter=swiftshader", "--enable-features=Vulkan"] })
	browser.on("disconnected", () => console.log("browser gone")); const page = await browser.newPage(); page.on("crash", () => console.log("page crash"))
	page.on("console", (m) => console.log(m.text()))
	await page.goto(`http://localhost:${server.address().port}/`)
	const out = await page.evaluate(async (count) => {
		await import("/trial.js")
		const T = globalThis.TRIAL
		console.log("compiling"); const g = await T.gpu(); console.log("compiled", g.compile)
		const s = await T.onGpu({ ...g, seed: "trial", count, batch: 1024 })
		const p = T.pool(4)
		const c = await p.run(T.split({ seed: "trial", systems: T.all(count), homes: new Int32Array(0), size: 100 }))
		p.stop()
		return { adapter: g.adapter, compile: g.compile, gpu: s.ms, cpu: c.ms, ...T.compare(s, c.parts) }
	}, count).catch((e) => e.message)
	console.log(typeof out === "string" ? out : JSON.stringify(out, null, 1).replace(/\n\s{3,}/g, " "))
	await browser.close()
	server.close()
})()
