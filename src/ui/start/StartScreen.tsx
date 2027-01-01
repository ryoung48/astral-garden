import type React from "react"
import { useState } from "react"
import { SHAPES } from "@/model/galaxy/shapes"
import { SIZES } from "@/model/galaxy/sizes"
import { GALAXY_STATS } from "@/model/galaxy/stats"
import { TEXT } from "@/shared/text"
import { Shell } from "@/ui/components/composites/Shell"
import { StatReadout } from "@/ui/components/composites/StatReadout"
import { Button } from "@/ui/components/primitives/Button"
import { Field } from "@/ui/components/primitives/Field"
import { Icon } from "@/ui/components/primitives/Icon"
import { SectionHead } from "@/ui/components/primitives/SectionHead"
import { SHAPE_LABELS, shapeTitle } from "@/ui/start/labels"
import { Preview } from "@/ui/start/Preview"
import type { StartScreenProps } from "@/ui/start/types"
import "./start.css"

export const StartScreen: React.FC<StartScreenProps> = ({ initial, busy, error, onStart }) => {
	const [seed, setSeed] = useState(initial.seed)
	const [shape, setShape] = useState(initial.shape)
	const [size, setSize] = useState(initial.size)
	const systems = GALAXY_STATS.systems(size)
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
			subtitle="Watch nations claim a galaxy"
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
							<div className="start-size">
								<label className="display" htmlFor="galaxy-size">
									Galaxy size
								</label>
								<input
									id="galaxy-size"
									type="range"
									min={0}
									max={SIZES.IDS.length - 1}
									value={SIZES.indexOf(size)}
									aria-valuetext={`${TEXT.capitalize(size)}, ${systems.value} systems`}
									onChange={(event) => setSize(SIZES.IDS[event.target.valueAsNumber]!)}
								/>
								<div>
									<StatReadout stat={systems} side="beside" />
									<StatReadout stat={GALAXY_STATS.empires(size)} side="beside" />
								</div>
							</div>
						</div>
						<div className="start-seed">
							<Field
								id="galaxy-seed"
								value={seed}
								onText={setSeed}
								lead={
									<label className="display" htmlFor="galaxy-seed">
										Seed
									</label>
								}
							>
								<Button variant="plain" title="Random seed" aria-label="Random seed" onClick={() => setSeed(crypto.randomUUID().slice(0, 8))}>
									<Icon name="shuffle" />
								</Button>
							</Field>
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
			status={`${shapeTitle(shape)}, ${systems.value} systems`}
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
