import { GalaxyMap } from "@/ui/map/GalaxyMap"
import { StartScreen } from "@/ui/start/StartScreen"
import { useGalaxy } from "@/ui/useGalaxy"
import { GENERATOR_WORKER } from "@/ui/workers/generator"

GENERATOR_WORKER.prepare()

export function App() {
	const { params, galaxy, busy, error, generate, discard } = useGalaxy()
	if (galaxy) return <GalaxyMap galaxy={galaxy} params={params} onBack={discard} />
	return <StartScreen initial={params} busy={busy} error={error} onStart={generate} />
}
