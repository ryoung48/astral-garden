import type { GenerateParams } from "@/model/galaxy/types"

export type StartScreenProps = {
	initial: GenerateParams
	busy: boolean
	error: string | null
	onStart: (params: GenerateParams) => void
}
