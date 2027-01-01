import { memo } from "react"
import { RANDOM } from "@/shared/random"
import "./sky.css"

const { random } = RANDOM.create(RANDOM.seedToNumber("orbit"))
const STARS = Array.from({ length: 1700 }, (_, id) => ({
	id,
	x: random() * 1600,
	y: random() * 1000,
	r: 0.3 + random() ** 5 * 1.25,
	opacity: 0.18 + random() * 0.76,
}))

export const Sky = memo(() => (
	<svg className="sky" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
		{STARS.map((star) => (
			<circle key={star.id} cx={star.x} cy={star.y} r={star.r} opacity={star.opacity} />
		))}
	</svg>
))
