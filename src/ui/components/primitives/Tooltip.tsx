import React, { useId, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import type { Stat, StatInput } from "@/shared/stat/types"
import "./tooltip.css"

type Anchor = {
	"aria-describedby"?: string
	onPointerEnter?: React.PointerEventHandler
	onPointerLeave?: React.PointerEventHandler
	onFocus?: React.FocusEventHandler
	onBlur?: React.FocusEventHandler
}

type Side = "below" | "beside"

type TooltipProps = {
	stat: Pick<Stat, "inputs" | "note" | "related">
	side: Side
	children: React.ReactElement<Anchor>
}

const GAP_PX = 8

const Inputs: React.FC<{ inputs: StatInput[] }> = ({ inputs }) => (
	<dl>
		{inputs.map(({ label, value }) => (
			<div key={label}>
				<dt>{label}</dt>
				<dd>{value}</dd>
			</div>
		))}
	</dl>
)

const Bubble: React.FC<{ id: string; anchor: Element; side: Side; stat: TooltipProps["stat"] }> = ({
	id,
	anchor,
	side,
	stat: { inputs, note, related = [] },
}) => {
	const bubble = useRef<HTMLDivElement>(null)
	useLayoutEffect(() => {
		const { style, offsetWidth, offsetHeight } = bubble.current!
		const at = anchor.getBoundingClientRect()
		const right = window.innerWidth - offsetWidth - GAP_PX
		const bottom = window.innerHeight - offsetHeight - GAP_PX
		const beside = side === "beside" && at.right + GAP_PX <= right
		const below = at.bottom + GAP_PX
		const top = beside ? Math.min(at.top, bottom) : below <= bottom ? below : at.top - offsetHeight - GAP_PX
		style.left = `${Math.max(GAP_PX, Math.min(beside ? at.right + GAP_PX : at.left, right))}px`
		style.top = `${Math.max(GAP_PX, top)}px`
	})
	return createPortal(
		<div role="tooltip" id={id} ref={bubble} className={related.length > 0 ? "tooltip tooltip-wide" : "tooltip"}>
			<section>
				{note && <p>{note}</p>}
				<Inputs inputs={inputs} />
			</section>
			{related.map((stat) => (
				<section key={stat.label}>
					<h3>
						<span>{stat.label}</span>
						<strong>{stat.value}</strong>
					</h3>
					{stat.note && <p>{stat.note}</p>}
					<Inputs inputs={stat.inputs} />
				</section>
			))}
		</div>,
		document.body,
	)
}

export const Tooltip: React.FC<TooltipProps> = ({ stat, side, children }) => {
	const id = useId()
	const [anchor, setAnchor] = useState<Element | null>(null)
	const show = (event: React.SyntheticEvent) => setAnchor(event.currentTarget)
	const hide = () => setAnchor(null)
	return (
		<>
			{React.cloneElement(children, {
				"aria-describedby": anchor ? id : undefined,
				onPointerEnter: show,
				onPointerLeave: hide,
				onFocus: show,
				onBlur: hide,
			})}
			{anchor && <Bubble id={id} anchor={anchor} side={side} stat={stat} />}
		</>
	)
}
