import type React from "react"
import { useState } from "react"
import { CLAIM } from "@/model/claim"
import { NAMING } from "@/model/naming"
import type { Naming } from "@/model/naming/types"
import { NATION } from "@/model/nation"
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
import "./world-rail.css"

type WorldRailProps = { naming: Naming; snapshot: Snapshot; onLocate: (nation: number) => void; onOpen: (system: number) => void }

const NationRow: React.FC<{ naming: Naming; snapshot: Snapshot; nation: number; onLocate: (nation: number) => void }> = ({
	naming,
	snapshot,
	nation,
	onLocate,
}) => {
	const stat = WORLD_STATS.nation({ naming, snapshot, nation })
	const target = snapshot.target[nation]!
	const progress = target === CLAIM.NONE ? null : CLAIM.progress({ elapsed: snapshot.day - snapshot.began[nation]!, bodies: snapshot.bodies[target]! })
	const color = NATION_COLOR.css(nation)
	return (
		<Tooltip inputs={stat.inputs} side="beside">
			<Row layout="nation" onClick={() => onLocate(nation)}>
				<Swatch color={color} shape="area" />
				<span>{stat.label}</span>
				{progress === null ? <small>Hemmed in</small> : <Meter share={progress.share} color={color} />}
				<strong>{stat.value}</strong>
			</Row>
		</Tooltip>
	)
}

export const WorldRail: React.FC<WorldRailProps> = ({ naming, snapshot, onLocate, onOpen }) => {
	const [tab, setTab] = useState<"nations" | "claims">("nations")
	const ranked = NATION.ranked(snapshot.held)
	const claims = WORLD.claimCount(snapshot)
	return (
		<>
			<Tabs
				label="Show in this list"
				tabs={[
					{ id: "nations", title: "Nations", count: TEXT.figure(ranked.length) },
					{ id: "claims", title: "Claims", count: TEXT.figure(claims) },
				]}
				active={tab}
				onSelect={setTab}
			/>
			{tab === "claims" ? (
				<VirtualList
					key="claims"
					label="Latest claims"
					count={claims}
					row={(back) => {
						const system = WORLD.latestClaim({ snapshot, back })
						const nation = snapshot.owner[system]!
						const name = NAMING.system({ naming, snapshot, system })
						return (
							<Row layout="claim" title={`Open ${name}`} onClick={() => onOpen(system)}>
								<Swatch color={NATION_COLOR.css(nation)} shape="area" />
								<span>{NAMING.nation({ naming, nation })}</span>
								<small>{name}</small>
							</Row>
						)
					}}
				/>
			) : (
				<VirtualList
					key="nations"
					label="Nations by power"
					count={ranked.length}
					row={(index) => <NationRow naming={naming} snapshot={snapshot} nation={ranked[index]!} onLocate={onLocate} />}
				/>
			)}
		</>
	)
}
