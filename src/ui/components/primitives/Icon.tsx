import type React from "react"
import "./icon.css"

const PATHS = {
	back: "M10 3 5 8l5 5",
	forward: "m6 3 5 5-5 5",
	pause: "M5.5 3v10M10.5 3v10",
	play: "M5 3v10l8-5z",
	close: "m4 4 8 8M12 4l-8 8",
	search: "M7 2.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9M10.300 10.300 14 14",
	plus: "M8 3v10M3 8h10",
	minus: "M3 8h10",
	shuffle: "M2 4.5h2c4 0 4 7 8 7h2M12 9.5l2 2-2 2M2 11.5h2c1.2 0 2-.6 2.700-1.500M9.300 6c.7-.9 1.500-1.500 2.700-1.500h2M12 2.500l2 2-2 2",
}

export const Icon: React.FC<{ name: keyof typeof PATHS }> = ({ name }) => (
	<svg className="icon" viewBox="0 0 16 16" aria-hidden="true">
		<path d={PATHS[name]} />
	</svg>
)
