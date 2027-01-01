export type Family = { onsets: string[]; vowels: string[]; middles: string[]; endings: string[]; realms: string[] }

export type FamilySource = Record<keyof Family, string>

export type AssignParams = { positions: Float32Array; homes: Int32Array; seed: string }
