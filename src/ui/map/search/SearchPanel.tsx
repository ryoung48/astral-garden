import type React from "react"
import { useEffect, useMemo, useState } from "react"
import { NAMING } from "@/model/naming"
import { FACETS } from "@/model/search/facets"
import type { Option } from "@/model/search/facets/types"
import { ENTITIES } from "@/model/system/entities"
import { SYSTEM_STATS } from "@/model/system/stats"
import { TEXT } from "@/shared/text"
import { Button } from "@/ui/components/primitives/Button"
import { Chip } from "@/ui/components/primitives/Chip"
import { Field } from "@/ui/components/primitives/Field"
import { Icon } from "@/ui/components/primitives/Icon"
import { Meter } from "@/ui/components/primitives/Meter"
import { Row } from "@/ui/components/primitives/Row"
import { SectionHead } from "@/ui/components/primitives/SectionHead"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import { VirtualList } from "@/ui/components/primitives/VirtualList"
import type { SearchPanelProps, Visit } from "@/ui/map/search/types"
import { useSystem } from "@/ui/system/useSystem"
import "./search.css"

const systemsText = (count: number) => `${TEXT.figure(count)} ${count === 1 ? "system" : "systems"}`

const OptionChip: React.FC<{ option: Option; count: number; pressed: boolean; onToggle: (option: number) => void }> = ({
	option,
	count,
	pressed,
	onToggle,
}) => (
	<Tooltip stat={{ note: option.note, inputs: [{ label: "Systems with this", value: TEXT.figure(count) }] }} side="beside">
		<Chip aria-pressed={pressed} disabled={count === 0 && !pressed} onClick={() => onToggle(option.id)}>
			{option.label} <small>{TEXT.figure(count)}</small>
		</Chip>
	</Tooltip>
)

type MatchProps = Omit<SearchPanelProps, "search"> & Visit

const Match: React.FC<MatchProps> = ({ seed, homes, naming, snapshot, system, entity, onLocate, onOpen }) => {
	const name = NAMING.system({ naming, snapshot, system })
	const nation = NAMING.claimant({ naming, snapshot, system })
	const { system: found } = useSystem({ seed, system, homes })
	const what = useMemo(() => {
		if (!found) return ""
		const ref = { system: NAMING.bodies({ naming, nation, system, title: name, bodies: found }), entity }
		return `${ENTITIES.name(ref)}, ${SYSTEM_STATS.kind(ref)}`
	}, [found, system, entity, naming, nation, name])
	return (
		<div className="search-match">
			<Row layout="match" title={`Show ${name} on the map`} onClick={() => onLocate(system)}>
				<span>{name}</span>
				<small>{what}</small>
			</Row>
			<Button variant="plain" aria-label={`Open ${name}`} title={`Open ${name}`} onClick={() => onOpen({ system, entity })}>
				<Icon name="forward" />
			</Button>
		</div>
	)
}

export const SearchPanel: React.FC<SearchPanelProps> = ({ search, ...place }) => {
	const { picks, active, found, progress, error, toggle, clear, open } = search
	const [text, setText] = useState("")
	const [browsing, setBrowsing] = useState(!active)
	const options = useMemo(() => FACETS.find({ text }), [text])
	useEffect(() => open(), [open])

	if (error) {
		return (
			<p className="search-note" role="alert">
				The search could not read this galaxy. {error}
			</p>
		)
	}
	const surveying = progress < 1 && (
		<output className="search-note">
			{progress === 0 ? "Preparing the survey" : `Surveying every system, ${TEXT.percent(progress)}`}
			<Meter share={progress} color="var(--color-primary)" />
		</output>
	)
	if (!found) return surveying

	const choosing = browsing || !active
	const facets = [...new Set(options.map(({ facet }) => facet))]
	return (
		<>
			<Field
				lead={<Icon name="search" />}
				aria-label="Find a filter"
				placeholder="Try ocean, sapient, black hole"
				value={text}
				onText={(typed) => {
					setText(typed)
					setBrowsing(true)
				}}
				onKeyDown={(event) => {
					if (event.key === "Escape") setText("")
					if (event.key !== "Enter") return
					const best = options.find(({ id }) => found.counts[id]! > 0 && !FACETS.has({ picks, option: id }))
					if (!best || !text.trim()) return
					toggle(best.id)
					setText("")
				}}
			>
				{text && (
					<Button variant="plain" aria-label="Clear text" title="Clear text" onClick={() => setText("")}>
						<Icon name="close" />
					</Button>
				)}
			</Field>
			{surveying}
			{active && (
				<div className="search-picks">
					{FACETS.picked(picks).map(({ id, label }) => (
						<Chip key={id} aria-pressed title={`Remove ${label}`} onClick={() => toggle(id)}>
							{label} <Icon name="close" />
						</Chip>
					))}
					<Button variant="plain" onClick={clear}>
						Clear all
					</Button>
				</div>
			)}
			{choosing ? (
				<div className="search-options">
					{facets.map((facet) => (
						<section key={facet}>
							<SectionHead {...FACETS.HEADS[facet]!} />
							<div>
								{options
									.filter((option) => option.facet === facet)
									.map((option) => (
										<OptionChip
											key={option.id}
											option={option}
											count={found.counts[option.id]!}
											pressed={FACETS.has({ picks, option: option.id })}
											onToggle={toggle}
										/>
									))}
							</div>
						</section>
					))}
					{facets.length === 0 && <p className="search-note">No filter fits “{text}”.</p>}
				</div>
			) : (
				<VirtualList
					key={picks.join()}
					label="Systems found"
					count={found.systems.length}
					row={(at) => <Match {...place} key={found.systems[at]} system={found.systems[at]!} entity={found.entities[at]!} />}
				/>
			)}
			{active && (
				<div className="search-submit">
					<Button
						variant={choosing ? "primary" : "plain"}
						onClick={() => {
							setText("")
							setBrowsing(!choosing)
						}}
					>
						{choosing ? `Show ${systemsText(found.systems.length)}` : "Change filters"}
					</Button>
				</div>
			)}
		</>
	)
}
