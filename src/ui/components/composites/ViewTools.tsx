import type React from "react"
import { Button } from "@/ui/components/primitives/Button"
import { Icon } from "@/ui/components/primitives/Icon"

type ViewToolsProps = { onZoom: (direction: 1 | -1) => void; onFit: () => void; atFarthest?: boolean; atNearest?: boolean }

export const ViewTools: React.FC<ViewToolsProps> = ({ onZoom, onFit, atFarthest, atNearest }) => (
	<>
		<Button variant="plain" aria-label="Zoom out" title="Zoom out" disabled={atFarthest} onClick={() => onZoom(-1)}>
			<Icon name="minus" />
		</Button>
		<Button variant="plain" title="Show everything" onClick={onFit}>
			Fit
		</Button>
		<Button variant="plain" aria-label="Zoom in" title="Zoom in" disabled={atNearest} onClick={() => onZoom(1)}>
			<Icon name="plus" />
		</Button>
	</>
)
