export type LengthId = "short" | "medium" | "long"

type Sounds<Listed> = { onsets: Listed; vowels: Listed; middles: Listed; endings: Listed; realms: Listed; stops: Listed }

export type Family = Sounds<string[]> & { length: number }

export type FamilySource = Sounds<string> & { length: LengthId }

export type AssignParams = { positions: Float32Array; homes: Int32Array; seed: string }
