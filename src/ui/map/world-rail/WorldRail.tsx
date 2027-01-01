import type React from "react"
import { useState } from "react"
import { CLAIM } from "@/model/claim"
import { NATION } from "@/model/nation"
import { SYSTEM } from "@/model/system"
import { WORLD } from "@/model/world"
import { WORLD_STATS } from "@/model/world/stats"
import type { Snapshot } from "@/model/world/types"
import { TEXT } from "@/shared/text"
import { NATION_COLOR } from "@/ui/components/nation-color"
import { Button } from "@/ui/components/primitives/Button"
import { Meter } from "@/ui/components/primitives/Meter"
import { Row } from "@/ui/components/primitives/Row"
import { Swatch } from "@/ui/components/primitives/Swatch"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import { VirtualList } from "@/ui/components/primitives/VirtualList"
import "./world-rail.css"

type WorldRailProps = { snapshot: Snapshot; onLocate: (nation: number) => void; onOpen: (system: number) => void }

const NationRow: React.FC<{ snapshot: Snapshot; nation: number; onLocate: (nation: number) => void }> = ({ snapshot, nation, onLocate }) => {
	const stat = WORLD_STATS.nation({ snapshot, nation })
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

export const WorldRail: React.FC<WorldRailProps> = ({ snapshot, onLocate, onOpen }) => {
	const [showClaims, setShowClaims] = useState(false)
	const ranked = NATION.ranked(snapshot.held)
	const claims = WORLD.claimCount(snapshot)
	return (
		<>
			<fieldset className="world-tabs" aria-label="Show in this list">
				<Button variant="plain" aria-pressed={!showClaims} onClick={() => setShowClaims(false)}>
					Nations <small>{TEXT.figure(ranked.length)}</small>
				</Button>
				<Button variant="plain" aria-pressed={showClaims} onClick={() => setShowClaims(true)}>
					Claims <small>{TEXT.figure(claims)}</small>
				</Button>
			</fieldset>
			{showClaims ? (
				<VirtualList
					key="claims"
					label="Latest claims"
					count={claims}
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
			) : (
				<VirtualList
					key="nations"
					label="Nations by power"
					count={ranked.length}
					row={(index) => <NationRow snapshot={snapshot} nation={ranked[index]!} onLocate={onLocate} />}
				/>
			)}
		</>
	)
}
