import type React from "react"
import { useState } from "react"
import { CLAIM } from "@/model/claim"
import { NAMING } from "@/model/naming"
import type { Naming } from "@/model/naming/types"
import { NATION } from "@/model/nation"
import { STAR } from "@/model/star"
import { WORLD } from "@/model/world"
import { WORLD_STATS } from "@/model/world/stats"
import type { Snapshot } from "@/model/world/types"
import { TEXT } from "@/shared/text"
import { Tabs } from "@/ui/components/composites/Tabs"
import { NATION_COLOR } from "@/ui/components/nation-color"
import { Meter } from "@/ui/components/primitives/Meter"
import { Row } from "@/ui/components/primitives/Row"
import { Swatch } from "@/ui/components/primitives/Swatch"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import { VirtualList } from "@/ui/components/primitives/VirtualList"
import { SearchPanel } from "@/ui/map/search/SearchPanel"
import type { SearchPanelProps } from "@/ui/map/search/types"
import "./world-rail.css"

type WorldRailProps = SearchPanelProps

const NationRow: React.FC<{ naming: Naming; snapshot: Snapshot; nation: number; onLocate: () => void }> = ({ naming, snapshot, nation, onLocate }) => {
	const stat = WORLD_STATS.nation({ naming, snapshot, nation })
	const target = snapshot.target[nation]!
	const progress = target === CLAIM.NONE ? null : CLAIM.progress({ elapsed: snapshot.day - snapshot.began[nation]!, bodies: snapshot.bodies[target]! })
	const color = NATION_COLOR.css(nation)
	return (
		<Tooltip stat={stat} side="beside">
			<Row layout="nation" onClick={onLocate}>
				<Swatch color={color} shape="square" />
				<span>{stat.label}</span>
				{progress === null ? <small>Hemmed in</small> : <Meter share={progress.share} color={color} />}
				<strong>{stat.value}</strong>
			</Row>
		</Tooltip>
	)
}

export const WorldRail: React.FC<WorldRailProps> = (props) => {
	const { naming, snapshot, homes, search, onLocate, onOpen } = props
	const [tab, setTab] = useState<"nations" | "claims" | "search">("nations")
	const ranked = NATION.ranked(snapshot.held)
	const claims = WORLD.claimCount(snapshot)
	return (
		<>
			<Tabs
				label="Show in this list"
				tabs={[
					{ id: "nations", title: "Nations", count: TEXT.figure(ranked.length) },
					{ id: "claims", title: "Claims", count: TEXT.figure(claims) },
					{ id: "search", title: "Search", count: search.active && search.found ? TEXT.figure(search.found.systems.length) : undefined },
				]}
				active={tab}
				onSelect={setTab}
			/>
			{tab === "search" && <SearchPanel {...props} />}
			{tab === "claims" && (
				<VirtualList
					key="claims"
					label="Latest claims"
					count={claims}
					row={(back) => {
						const system = WORLD.latestClaim({ snapshot, back })
						const nation = snapshot.owner[system]!
						const name = NAMING.system({ naming, snapshot, system })
						return (
							<Row layout="claim" title={`Open ${name}`} onClick={() => onOpen({ system, entity: STAR.PRIMARY })}>
								<Swatch color={NATION_COLOR.css(nation)} shape="square" />
								<span>{NAMING.nation({ naming, nation })}</span>
								<small>{name}</small>
							</Row>
						)
					}}
				/>
			)}
			{tab === "nations" && (
				<VirtualList
					key="nations"
					label="Nations by power"
					count={ranked.length}
					row={(index) => <NationRow naming={naming} snapshot={snapshot} nation={ranked[index]!} onLocate={() => onLocate(homes[ranked[index]!]!)} />}
				/>
			)}
		</>
	)
}
