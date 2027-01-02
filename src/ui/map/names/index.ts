import { CLAIM } from "@/model/claim"
import { BOX } from "@/shared/box"
import type { Box } from "@/shared/box/types"
import { TOKENS } from "@/ui/components/tokens"
import { SPOT } from "@/ui/map/names/spot"
import type { Spot } from "@/ui/map/names/spot/types"
import type { Lettering, Names, NamesParams, NamesView } from "@/ui/map/names/types"

const STYLE = TOKENS.map.name
const MEASURED_PX = 100

function _boxes({ x, y, angle, fontPx, length }: Lettering): Box[] {
	const count = Math.ceil(length / fontPx)
	const step = length / count
	const cos = Math.cos(angle)
	const sin = Math.sin(angle)
	const width = step * cos + fontPx * Math.abs(sin)
	const height = step * Math.abs(sin) + fontPx * cos
	return Array.from({ length: count }, (_, index) => {
		const along = (index + 0.5) * step - length / 2
		return { x: x + along * cos, y: y - along * sin, width, height }
	})
}

function create({ canvas, galaxy, names, spacing, onChange }: NamesParams): Names {
	const { positions, homes, systemCount } = galaxy
	const ctx = canvas.getContext("2d")!
	const titles = names.map((name) => name.toUpperCase())
	const family = getComputedStyle(canvas).fontFamily
	const aspects = new Float32Array(homes.length)
	const nationGap = galaxy.radius * Math.sqrt(Math.PI / homes.length)
	const reach = new Float32Array(homes.length)
	const held = new Uint32Array(homes.length)
	const head = new Int32Array(homes.length).fill(CLAIM.NONE)
	const next = new Int32Array(systemCount)
	const fitted = new Uint32Array(homes.length)
	const spots: Spot[] = []
	let cursor = 0
	let disposed = false

	function style(fontPx: number): void {
		ctx.font = `${STYLE.weight} ${fontPx}px ${family}`
		ctx.letterSpacing = `${fontPx * STYLE.letterGap}px`
	}

	function measure(): void {
		style(MEASURED_PX)
		for (const [nation, title] of titles.entries()) aspects[nation] = ctx.measureText(title).width / MEASURED_PX
	}

	async function load(): Promise<void> {
		await document.fonts.load(`${STYLE.weight} ${MEASURED_PX}px ${family}`, titles.join(""))
		if (disposed) return
		measure()
		onChange()
	}

	function spotOf(nation: number): Spot {
		if (spots[nation] && held[nation]! < fitted[nation]! * STYLE.refit) return spots[nation]
		const systems = new Int32Array(held[nation]!)
		for (let system = head[nation]!, index = 0; system !== CLAIM.NONE; system = next[system]!) systems[index++] = system
		const found = SPOT.find({ galaxy, systems, spacing })
		fitted[nation] = held[nation]!
		if (!spots[nation] || found.width > spots[nation].width * STYLE.regrow) spots[nation] = found
		return spots[nation]!
	}

	function write({ nation, x, y, angle, fontPx }: Lettering): void {
		style(fontPx)
		ctx.lineWidth = fontPx * STYLE.haloShare
		ctx.save()
		ctx.translate(x, y)
		ctx.rotate(-angle)
		ctx.strokeText(titles[nation]!, (fontPx * STYLE.letterGap) / 2, 0)
		ctx.fillText(titles[nation]!, (fontPx * STYLE.letterGap) / 2, 0)
		ctx.restore()
	}

	function draw({ left, top, scale, dimmed }: NamesView): void {
		const ratio = window.devicePixelRatio
		const width = canvas.clientWidth
		const height = canvas.clientHeight
		canvas.width = Math.round(width * ratio)
		canvas.height = Math.round(height * ratio)
		const { fromPx, toPx, least } = STYLE.fade
		const near = Math.min(1, Math.max(0, (spacing / scale - fromPx) / (toPx - fromPx)))
		ctx.scale(ratio, ratio)
		ctx.globalAlpha = STYLE.opacity * (1 - (1 - least) * near) * (dimmed ? TOKENS.map.mark.dimmed : 1)
		ctx.textAlign = "center"
		ctx.textBaseline = "middle"
		ctx.lineJoin = "round"
		ctx.fillStyle = STYLE.color
		ctx.strokeStyle = STYLE.halo
		const occupied: Box[] = []
		const fitting: Lettering[] = []
		const small: Lettering[] = []
		const place = (choices: Lettering[]) => {
			const free = choices.find((lettering) => !_boxes(lettering).some((box) => occupied.some((other) => BOX.overlaps(box, other))))
			if (!free) return
			occupied.push(..._boxes(free))
			write(free)
		}
		for (let nation = 0; nation < homes.length; nation++) {
			const aspect = aspects[nation]!
			const leastLength = STYLE.minPx * aspect
			const around = (reach[nation]! + spacing) / scale
			const isNew = held[nation]! <= STYLE.fewSystems
			if (held[nation] === 0 || leastLength > (isNew ? nationGap / scale : 2 * around * STYLE.overflow)) continue
			const homeX = (positions[2 * homes[nation]!]! - left) / scale
			const homeY = (top - positions[2 * homes[nation]! + 1]!) / scale
			const margin = around + leastLength
			if (homeX < -margin || homeY < -margin || homeX > width + margin || homeY > height + margin) continue
			const spot = spotOf(nation)
			const at = { nation, x: (spot.x - left) / scale, y: (top - spot.y) / scale }
			const widest = (spot.width * STYLE.fill) / aspect / scale
			if (widest >= STYLE.minPx) {
				const fontPx = Math.max(STYLE.minPx, Math.min(widest, (spacing * STYLE.tallest) / scale))
				fitting.push({ ...at, angle: spot.angle, fontPx, length: fontPx * aspect })
			} else if (isNew || widest * STYLE.overflow >= STYLE.minPx) small.push({ ...at, angle: 0, fontPx: STYLE.minPx, length: leastLength })
		}
		const strongest = (a: Lettering, b: Lettering) => held[b.nation]! - held[a.nation]! || a.nation - b.nation
		for (const lettering of fitting.sort(strongest)) {
			const sizes = STYLE.shrink.map((share) => Math.max(STYLE.minPx, lettering.fontPx * share))
			place(sizes.map((fontPx) => ({ ...lettering, fontPx, length: fontPx * aspects[lettering.nation]! })))
		}
		const aside = (spacing * STYLE.aside) / scale + STYLE.minPx
		for (const lettering of small.sort(strongest)) {
			const offsets = held[lettering.nation]! > STYLE.fewSystems ? [0, aside, -aside] : [aside, -aside, 0]
			place(offsets.map((offset) => ({ ...lettering, y: lettering.y + offset })))
		}
	}

	measure()
	load().catch((error) => console.error(error))

	return {
		update({ owner, log, logged }) {
			for (; cursor < logged; cursor++) {
				const system = log[cursor]!
				const nation = owner[system]!
				const home = homes[nation]!
				next[system] = head[nation]!
				head[nation] = system
				held[nation]!++
				const distance = Math.hypot(positions[2 * system]! - positions[2 * home]!, positions[2 * system + 1]! - positions[2 * home + 1]!)
				reach[nation] = Math.max(reach[nation]!, distance)
			}
		},
		draw,
		dispose() {
			disposed = true
		},
	}
}

export const NAMES = { create }
