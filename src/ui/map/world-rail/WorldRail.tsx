import type React from "react"
import { CLAIM } from "@/model/claim"
import { NATION } from "@/model/nation"
import { SYSTEM } from "@/model/system"
import { WORLD } from "@/model/world"
import { WORLD_STATS } from "@/model/world/stats"
import type { Snapshot } from "@/model/world/types"
import { TEXT } from "@/shared/text"
import { NATION_COLOR } from "@/ui/components/nation-color"
import { Meter } from "@/ui/components/primitives/Meter"
import { Row } from "@/ui/components/primitives/Row"
import { SectionHead } from "@/ui/components/primitives/SectionHead"
import { Swatch } from "@/ui/components/primitives/Swatch"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import { VirtualList } from "@/ui/components/primitives/VirtualList"
import "./world-rail.css"

type WorldRailProps = { snapshot: Snapshot; onLocate: (nation: number) => void; onOpen: (system: number) => void }

const NationRow: React.FC<{ snapshot: Snapshot; nation: number; rank: number; onLocate: (nation: number) => void }> = ({
	snapshot,
	nation,
	rank,
	onLocate,
}) => {
	const stat = WORLD_STATS.nation({ snapshot, nation })
	const target = snapshot.target[nation]!
	const progress = target === CLAIM.NONE ? null : CLAIM.progress({ elapsed: snapshot.day - snapshot.began[nation]!, bodies: snapshot.bodies[target]! })
	const color = NATION_COLOR.css(nation)
	return (
		<Tooltip inputs={stat.inputs} side="beside">
			<Row layout="nation" onClick={() => onLocate(nation)}>
				<small>{rank}</small>
				<Swatch color={color} shape="area" />
				<span>{stat.label}</span>
				<small>{progress === null ? "Hemmed in" : progress.phase === CLAIM.SURVEY ? "Survey" : "Outpost"}</small>
				<Meter share={progress?.share ?? 0} color={color} />
				<strong>{stat.value}</strong>
			</Row>
		</Tooltip>
	)
}

export const WorldRail: React.FC<WorldRailProps> = ({ snapshot, onLocate, onOpen }) => {
	const ranked = NATION.ranked(snapshot.held)
	const claims = WORLD.claimCount(snapshot)
	return (
		<>
			<SectionHead title={`${TEXT.figure(ranked.length)} nations`} note="Current claim / Power" />
			<VirtualList
				label="Nations by power"
				count={ranked.length}
				sizing="content"
				row={(index) => <NationRow snapshot={snapshot} nation={ranked[index]!} rank={index + 1} onLocate={onLocate} />}
			/>
			<SectionHead title="Latest claims" note={claims === 0 ? "None yet" : TEXT.figure(claims)} />
			<VirtualList
				label="Latest claims"
				count={claims}
				sizing="fill"
				row={(back) => {
					const system = WORLD.latestClaim({ snapshot, back })
					const nation = snapshot.owner[system]!
					return (
						<Row layout="claim" title={`Open ${SYSTEM.name(system)}`} onClick={() => onOpen(system)}>
							<Swatch color={NATION_COLOR.css(nation)} shape="area" />
							<span>{NATION.name(nation)}</span>
							<small>{SYSTEM.name(system)}</small>
						</Row>
					)
				}}
			/>
		</>
	)
}
