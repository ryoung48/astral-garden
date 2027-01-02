import { execFileSync } from "node:child_process"
import { existsSync, readdirSync } from "node:fs"

const DRIVERS = "/usr/share/vulkan/icd.d"
const PACKAGES = ["mesa-vulkan-drivers", "libvulkan1"]
const HELP = `The tests build systems through WebGPU, which needs a Vulkan driver. Without a graphics card, run: sudo apt-get install -y ${PACKAGES.join(" ")}`

function _hasDriver(): boolean {
	return process.platform !== "linux" || (existsSync(DRIVERS) && readdirSync(DRIVERS).length > 0)
}

export default function setup(): void {
	if (_hasDriver()) return
	if (process.env.CLAUDE_CODE_REMOTE !== "true") throw new Error(HELP)
	const run = (...args: string[]) => execFileSync("apt-get", args, { stdio: "ignore", env: { ...process.env, DEBIAN_FRONTEND: "noninteractive" } })
	try {
		run("update")
	} catch {}
	run("install", "-y", "--no-install-recommends", ...PACKAGES)
	if (!_hasDriver()) throw new Error(HELP)
}
