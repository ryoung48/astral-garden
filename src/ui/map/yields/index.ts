import { DEPOSIT_TOTALS } from "@/model/system/deposits/totals"
import { BOX } from "@/shared/box"
import type { Box } from "@/shared/box/types"
import { RESOURCE_ART } from "@/ui/art/resources"
import type { YieldRow } from "@/ui/art/resources/types"
import { TOKENS } from "@/ui/components/tokens"
import type { Yields, YieldsParams, YieldsView } from "@/ui/map/yields/types"
import { YIELDS_WORKER } from "@/ui/workers/yields"

const STYLE = TOKENS.yields
const { KINDS, NATIVES_FROM, STRIDE } = DEPOSIT_TOTALS
const MOST_PER_BATCH = 256

function _sum(amounts: Uint16Array): number {
	return amounts.reduce((sum, amount) => sum + amount, 0)
}

function create({ canvas, galaxy, seed, onChange }: YieldsParams): Yields {
	const { positions, homes, systemCount } = galaxy
	const ctx = canvas.getContext("2d")!
	const font = getComputedStyle(canvas).fontFamily
	const rows = new Map<number, YieldRow[]>()
	const richness = new Uint16Array(systemCount)
	const worlds = new Uint16Array(systemCount)
	let wanted: Set<number> | null = null
	let asking = false
	let disposed = false

	async function ask(missing: number[]): Promise<void> {
		asking = true
		const systems = Int32Array.from(missing.slice(0, MOST_PER_BATCH))
		const totals = await YIELDS_WORKER.total({ seed, systems, homes })
		asking = false
		for (const [at, system] of systems.entries()) {
			const held = totals.subarray(at * STRIDE, (at + 1) * STRIDE)
			rows.set(
				system,
				[RESOURCE_ART.row(held), RESOURCE_ART.worlds({ scores: held.subarray(KINDS, NATIVES_FROM), natives: held.subarray(NATIVES_FROM) })].filter(
					(row) => row !== null,
				),
			)
			richness[system] = _sum(held.subarray(0, KINDS))
			worlds[system] = _sum(held.subarray(KINDS))
		}
		if (!disposed) onChange()
	}

	function draw({ left, top, scale, starPx, spacingPx }: YieldsView): void {
		const ratio = window.devicePixelRatio
		const width = canvas.clientWidth
		const height = canvas.clientHeight
		canvas.width = Math.round(width * ratio)
		canvas.height = Math.round(height * ratio)
		if (spacingPx < STYLE.leastSpacingPx) return
		ctx.scale(ratio, ratio)
		const near: number[] = []
		const occupied: Box[] = []
		const x = (system: number) => (positions[2 * system]! - left) / scale
		const y = (system: number) => (top - positions[2 * system + 1]!) / scale
		for (let system = 0; system < systemCount; system++) {
			const margin = STYLE.viewMarginPx
			if (x(system) < -margin || y(system) < -margin || x(system) > width + margin || y(system) > height + margin) continue
			occupied.push({ x: x(system), y: y(system), width: starPx, height: starPx })
			if (!wanted || wanted.has(system)) near.push(system)
		}
		const missing = near.filter((system) => !rows.has(system))
		if (missing.length > 0 && !asking) ask(missing).catch((error) => console.error(error))
		for (const system of near.sort((a, b) => worlds[b]! - worlds[a]! || richness[b]! - richness[a]! || a - b)) {
			const lines = rows.get(system)
			if (!lines?.length) continue
			const height = lines.length * STYLE.heightPx
			const width = Math.max(...lines.map((line) => line.width))
			const away = starPx / 2 + STYLE.offsetPx + height / 2
			const box = [away, -away]
				.map((offset) => ({ x: x(system), y: y(system) + offset, width, height }))
				.find((place) => !occupied.some((other) => BOX.overlaps(place, other)))
			if (!box) continue
			occupied.push(box)
			for (const [at, row] of lines.entries()) {
				RESOURCE_ART.draw({ ctx, row, x: box.x - row.width / 2, y: box.y - height / 2 + at * STYLE.heightPx, font })
			}
		}
	}

	return {
		draw,
		only(systems) {
			wanted = systems && new Set(systems)
		},
		dispose() {
			disposed = true
		},
	}
}

export const YIELDS = { create }
