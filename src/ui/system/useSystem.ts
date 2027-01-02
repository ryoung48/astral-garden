import { useEffect, useState } from "react"
import { DECODE } from "@/model/system/generator/decode"
import type { Built, UseSystemParams } from "@/ui/system/types"
import { GENERATOR_WORKER } from "@/ui/workers/generator"

const SLOW_MS = 400
const WAITING: Built = { system: null, slow: false, error: null }

export function useSystem({ seed, system, homes }: UseSystemParams): Built {
	const [built, setBuilt] = useState(WAITING)
	useEffect(() => {
		let left = false
		const show = (next: Built) => {
			if (!left) setBuilt(next)
		}
		const timer = setTimeout(() => show({ ...WAITING, slow: true }), SLOW_MS)
		GENERATOR_WORKER.run({ seed, homes, systems: Int32Array.of(system) })
			.then((batch) => show({ ...WAITING, system: DECODE.system({ batch, at: 0 }) }))
			.catch((error: Error) => show({ ...WAITING, error: error.message }))
			.finally(() => clearTimeout(timer))
		return () => {
			left = true
			clearTimeout(timer)
		}
	}, [seed, system, homes])
	return built
}
