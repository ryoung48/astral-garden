import type React from "react"
import { useState } from "react"
import { SHAPES } from "@/model/galaxy/shapes"
import { SIZES } from "@/model/galaxy/sizes"
import { GALAXY_STATS } from "@/model/galaxy/stats"
import { TEXT } from "@/shared/text"
import { Reading } from "@/ui/components/composites/Reading"
import { Shell } from "@/ui/components/composites/Shell"
import { Button } from "@/ui/components/primitives/Button"
import { Icon } from "@/ui/components/primitives/Icon"
import { Row } from "@/ui/components/primitives/Row"
import { SectionHead } from "@/ui/components/primitives/SectionHead"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import { SHAPE_LABELS, shapeTitle } from "@/ui/start/labels"
import { Preview } from "@/ui/start/Preview"
import type { StartScreenProps } from "@/ui/start/types"
import "./start.css"

const CONTROLS = [
	["Pan", "Drag"],
	["Zoom", "Scroll"],
	["Open a system", "Click a star"],
	["Pause", "Space"],
	["Speed", "1 to 7"],
	["Back", "Esc"],
] as const

export const StartScreen: React.FC<StartScreenProps> = ({ initial, busy, error, onStart }) => {
	const [seed, setSeed] = useState(initial.seed)
	const [shape, setShape] = useState(initial.shape)
	const [size, setSize] = useState(initial.size)
	const cycle = (step: number) => setShape(SHAPES.IDS[(SHAPES.IDS.indexOf(shape) + step + SHAPES.IDS.length) % SHAPES.IDS.length]!)
	return (
		<Shell
			lead={
				<svg viewBox="0 0 44 44" aria-hidden="true">
					<path fill="currentColor" d="M22 0l4 17 15 5-15 4-4 18-4-18L3 22l15-5z" />
					<ellipse cx="22" cy="22" rx="22" ry="10" transform="rotate(-42 22 22)" stroke="currentColor" strokeWidth="1.6" fill="none" />
				</svg>
			}
			title="Astral Garden"
			subtitle="Watch nations claim a galaxy, system by system"
			readings={CONTROLS.map(([label, value]) => <Reading key={label} label={label} value={value} />)}
			rail={
				<form
					className="start-form"
					onSubmit={(event) => {
						event.preventDefault()
						if (!busy && seed.trim()) onStart({ seed: seed.trim(), shape, size })
					}}
				>
					<fieldset className="start-fields" disabled={busy}>
						<div className="start-options">
							<SectionHead id="shape-title" title="Galaxy shape" />
							<fieldset className="start-shapes" aria-labelledby="shape-title">
								{SHAPES.IDS.map((id) => (
									<Button variant="plain" key={id} aria-pressed={id === shape} onClick={() => setShape(id)}>
										<Preview compact shape={id} seed="thumbnail" />
										{SHAPE_LABELS[id]}
									</Button>
								))}
							</fieldset>
							<SectionHead id="size-title" title="Galaxy size" note="Systems / Empires" />
							<fieldset className="start-sizes" aria-labelledby="size-title">
								{SIZES.IDS.map((id) => {
									const systems = GALAXY_STATS.systems(id)
									return (
										<Tooltip key={id} inputs={systems.inputs} side="beside">
											<Row layout="size" aria-pressed={id === size} onClick={() => setSize(id)}>
												<span>{TEXT.capitalize(id)}</span>
												<strong>{systems.value}</strong>
												<small>{TEXT.figure(SIZES.START_COUNT[SIZES.indexOf(id)]!)}</small>
											</Row>
										</Tooltip>
									)
								})}
							</fieldset>
						</div>
						<div className="start-seed">
							<label htmlFor="galaxy-seed">Seed</label>
							<input id="galaxy-seed" value={seed} onChange={(event) => setSeed(event.target.value)} autoComplete="off" spellCheck={false} />
							<Button variant="plain" title="Random seed" aria-label="Random seed" onClick={() => setSeed(crypto.randomUUID().slice(0, 8))}>
								<Icon name="shuffle" />
							</Button>
						</div>
						{error && (
							<p className="start-error" role="alert">
								{error}
							</p>
						)}
						<div className="start-submit">
							<Button variant="primary" type="submit" disabled={busy || !seed.trim()}>
								<span aria-live="polite">{busy ? "Generating galaxy…" : "Start simulation"}</span>
								<Icon name="forward" />
							</Button>
						</div>
					</fieldset>
				</form>
			}
			status={`Preview: ${shapeTitle(shape)}`}
			tools={
				<>
					<Button variant="plain" disabled={busy} title="Previous shape" aria-label="Previous shape" onClick={() => cycle(-1)}>
						<Icon name="back" />
					</Button>
					<Button variant="plain" disabled={busy} title="Next shape" aria-label="Next shape" onClick={() => cycle(1)}>
						<Icon name="forward" />
					</Button>
				</>
			}
		>
			<div className="start-preview" key={shape}>
				<Preview compact={false} shape={shape} seed={seed.trim()} />
			</div>
		</Shell>
	)
}
