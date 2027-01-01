import type { Galaxy, GenerateParams } from "@/model/galaxy/types"

export type GalaxyMapProps = {
	galaxy: Galaxy
	params: GenerateParams
	onBack: () => void
}
