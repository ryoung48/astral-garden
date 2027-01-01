import type React from "react"
import { Icon } from "@/ui/components/primitives/Icon"
import "./disclosure.css"

type DisclosureProps = { label: string; open: boolean; onToggle: () => void }

export const Disclosure: React.FC<DisclosureProps> = ({ label, open, onToggle }) => (
	<button type="button" className="disclosure" aria-label={label} aria-expanded={open} onClick={onToggle}>
		<Icon name="forward" />
	</button>
)
