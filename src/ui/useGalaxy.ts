import { useCallback, useState } from "react"
import { SIZES } from "@/model/galaxy/sizes"
import type { Galaxy, GenerateParams } from "@/model/galaxy/types"
import { GALAXY_WORKER } from "@/ui/workers/galaxy"

const INITIAL: GenerateParams = { seed: "star-narratives", shape: "spiral_2", size: SIZES.DEFAULT }

export function useGalaxy() {
	const [params, setParams] = useState(INITIAL)
	const [galaxy, setGalaxy] = useState<Galaxy | null>(null)
	const [busy, setBusy] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const generate = useCallback(async (next: GenerateParams) => {
		setParams(next)
		setBusy(true)
		setError(null)
		try {
			setGalaxy(await GALAXY_WORKER.generate(next))
		} catch (failure) {
			setError(`Could not generate this galaxy (${(failure as Error).message}). Try another seed, shape or size.`)
		} finally {
			setBusy(false)
		}
	}, [])

	const discard = useCallback(() => setGalaxy(null), [])

	return { params, galaxy, busy, error, generate, discard }
}
