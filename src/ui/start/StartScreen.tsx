import type React from "react"
import { useState } from "react"
import { SHAPES } from "@/model/galaxy/shapes"
import type { ShapeId } from "@/model/galaxy/shapes/types"
import { SIZES } from "@/model/galaxy/sizes"
import { GALAXY_STATS } from "@/model/galaxy/stats"
import { Button } from "@/ui/components/primitives/Button"
import { Sky } from "@/ui/components/primitives/Sky"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import { SHAPE_LABELS } from "@/ui/start/labels"
import { Preview } from "@/ui/start/Preview"
import type { StartScreenProps } from "@/ui/start/types"
import "./start.css"

const CONTROLS = [
	["Pan map", "Drag"],
	["Zoom", "Scroll"],
	["Pause or resume", "Space"],
	["Back", "Esc"],
]

const title = (shape: ShapeId) => (shape.startsWith("spiral") ? SHAPE_LABELS[shape].replace(" arms", "-arm spiral") : SHAPE_LABELS[shape])

export const StartScreen: React.FC<StartScreenProps> = ({ initial, busy, error, onStart }) => {
	const [seed, setSeed] = useState(initial.seed)
	const [shape, setShape] = useState(initial.shape)
	const [size, setSize] = useState(initial.size)
	const cycle = (step: number) => setShape(SHAPES.IDS[(SHAPES.IDS.indexOf(shape) + step + SHAPES.IDS.length) % SHAPES.IDS.length]!)
	return (
		<main className="sr-start">
			<Sky />
			<header>
				<div className="sr-brand">
					<svg viewBox="0 0 44 44" aria-hidden="true">
						<path fill="currentColor" d="M22 0l4 17 15 5-15 4-4 18-4-18L3 22l15-5z" />
						<ellipse cx="22" cy="22" rx="22" ry="10" transform="rotate(-42 22 22)" stroke="currentColor" strokeWidth="1.6" fill="none" />
					</svg>
					Star Narratives
				</div>
				<details>
					<summary>
						Controls <span>?</span>
					</summary>
					<div>
						{CONTROLS.map(([label, key]) => (
							<p key={label}>
								{label}
								<kbd>{key}</kbd>
							</p>
						))}
					</div>
				</details>
			</header>
			<form
				onSubmit={(event) => {
					event.preventDefault()
					if (!busy && seed.trim()) onStart({ seed: seed.trim(), shape, size })
				}}
			>
				<fieldset disabled={busy}>
					<div className="sr-kicker">Observer mode</div>
					<h1>New galaxy</h1>
					<p>Watch nations claim the galaxy one system at a time.</p>
					<h2 id="shape-title">Galaxy shape</h2>
					<fieldset className="sr-choices sr-shapes" aria-labelledby="shape-title">
						{SHAPES.IDS.map((id) => (
							<Button variant="cell" key={id} aria-pressed={id === shape} onClick={() => setShape(id)}>
								<Preview compact shape={id} seed="thumbnail" />
								{SHAPE_LABELS[id]}
							</Button>
						))}
					</fieldset>
					<h2 id="size-title">Number of systems</h2>
					<fieldset className="sr-choices sr-sizes" aria-labelledby="size-title">
						{SIZES.IDS.map((id) => (
							<Tooltip key={id} inputs={GALAXY_STATS.systems(id).inputs} side="above">
								<Button variant="cell" aria-pressed={id === size} onClick={() => setSize(id)}>
									<strong>{GALAXY_STATS.systems(id).value}</strong>
									{SIZES.START_COUNT[SIZES.indexOf(id)]} empires
								</Button>
							</Tooltip>
						))}
					</fieldset>
					<label htmlFor="galaxy-seed">Galaxy seed</label>
					<div className="sr-seed">
						<input id="galaxy-seed" value={seed} onChange={(event) => setSeed(event.target.value)} autoComplete="off" spellCheck={false} />
						<Button variant="plain" title="Randomize seed" aria-label="Randomize seed" onClick={() => setSeed(crypto.randomUUID().slice(0, 8))}>
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M3 6h3c5 0 6 12 11 12h4m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q1.5-3 3-3h4m-3-3 3 3-3 3" />
							</svg>
						</Button>
					</div>
					{error && <p role="alert">{error}</p>}
					{busy ? (
						<output className="sr-loading">Generating galaxy…</output>
					) : (
						<Button variant="primary" type="submit" disabled={!seed.trim()}>
							Start simulation
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M3 12h17m-7-7 7 7-7 7" />
							</svg>
						</Button>
					)}
				</fieldset>
			</form>
			<figure>
				<div className="sr-disc" key={shape}>
					<Preview compact={false} shape={shape} seed={seed.trim()} />
				</div>
				<figcaption>
					<Button variant="plain" disabled={busy} aria-label="Previous shape" onClick={() => cycle(-1)}>
						‹
					</Button>
					<div aria-live="polite">
						<small>Galaxy preview</small>
						{title(shape)}
					</div>
					<Button variant="plain" disabled={busy} aria-label="Next shape" onClick={() => cycle(1)}>
						›
					</Button>
				</figcaption>
			</figure>
		</main>
	)
}
