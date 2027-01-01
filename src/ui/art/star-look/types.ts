import type { TOKENS } from "@/ui/components/tokens"

export type Look = keyof typeof TOKENS.map.stars.colors | "blackHole"
