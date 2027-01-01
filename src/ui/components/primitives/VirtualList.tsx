import type React from "react"
import { useEffect, useRef, useState } from "react"
import "./virtual-list.css"

type VirtualListProps = { label: string; count: number; sizing: "content" | "fill"; row: (index: number) => React.ReactNode }

const SPARE_ROWS = 2

export const VirtualList: React.FC<VirtualListProps> = ({ label, count, sizing, row }) => {
	const list = useRef<HTMLUListElement>(null)
	const probe = useRef<HTMLLIElement>(null)
	const [top, setTop] = useState(0)
	const [view, setView] = useState({ height: 0, line: 1 })

	useEffect(() => {
		const observer = new ResizeObserver(() => setView({ height: list.current!.clientHeight, line: probe.current!.offsetHeight }))
		observer.observe(list.current!)
		return () => observer.disconnect()
	}, [])

	const first = Math.max(0, Math.min(count, Math.floor(top / view.line) - SPARE_ROWS))
	const last = view.height === 0 ? first : Math.min(count, Math.ceil((top + view.height) / view.line) + SPARE_ROWS)
	const shown = Array.from({ length: last - first }, (_, offset) => first + offset)
	return (
		<ul ref={list} className={`virtual-list virtual-list-${sizing}`} aria-label={label} onScroll={(event) => setTop(event.currentTarget.scrollTop)}>
			<li ref={probe} className="virtual-list-probe" aria-hidden="true" />
			<li style={{ height: first * view.line }} aria-hidden="true" />
			{shown.map((index) => (
				<li key={index}>{row(index)}</li>
			))}
			<li style={{ height: (count - last) * view.line }} aria-hidden="true" />
		</ul>
	)
}
