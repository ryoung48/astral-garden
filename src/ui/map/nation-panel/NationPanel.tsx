import type React from "react"
import { CLAIM } from "@/model/claim"
import { NATION } from "@/model/nation"
import { WORLD_STATS } from "@/model/world/stats"
import type { Snapshot } from "@/model/world/types"
import { NATION_COLOR } from "@/ui/components/nation-color"
import { Tooltip } from "@/ui/components/primitives/Tooltip"
import "./nation-panel.css"

const LISTED = 10

export const NationPanel: React.FC<{ snapshot: Snapshot }> = ({ snapshot }) => (
	<aside className="nation-panel">
		<h2 className="micro">
			Power · top {Math.min(LISTED, snapshot.held.length)} of {snapshot.held.length} nations
		</h2>
		<ol>
			{NATION.ranked({ held: snapshot.held, limit: LISTED }).map((nation) => {
				const stat = WORLD_STATS.nation({ snapshot, nation })
				const target = snapshot.target[nation]!
				const progress = target === CLAIM.NONE ? null : CLAIM.progress({ elapsed: snapshot.day - snapshot.began[nation]!, bodies: snapshot.bodies[target]! })
				return (
					<li key={nation}>
						<Tooltip inputs={stat.inputs} side="left">
							<button type="button">
								<i style={{ background: NATION_COLOR.css(nation) }} />
								<span>{stat.label}</span>
								<small>{progress === null ? "Hemmed in" : progress.phase === CLAIM.SURVEY ? "Survey" : "Outpost"}</small>
								<strong>{stat.value}</strong>
							</button>
						</Tooltip>
					</li>
				)
			})}
		</ol>
		<p className="micro">Ring on map: thin = survey, thick = outpost</p>
	</aside>
)
