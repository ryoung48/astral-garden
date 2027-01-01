import { Button } from "@/ui/components/primitives/Button"
import "./tabs.css"

type TabsProps<Id extends string> = {
	label: string
	tabs: { id: Id; title: string; count?: string }[]
	active: Id
	onSelect: (id: Id) => void
}

export const Tabs = <Id extends string>({ label, tabs, active, onSelect }: TabsProps<Id>) => (
	<fieldset className="tabs" aria-label={label}>
		{tabs.map(({ id, title, count }) => (
			<Button key={id} variant="plain" aria-pressed={id === active} onClick={() => onSelect(id)}>
				{title} {count && <small>{count}</small>}
			</Button>
		))}
	</fieldset>
)
