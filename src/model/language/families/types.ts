export type LengthId = "short" | "medium" | "long"

export type ShapeId = "" | "v" | "c"

type Sounds<Listed> = { onsets: Listed; vowels: Listed; middles: Listed; endings: Listed; realms: Listed }

export type Styles = {
	stops: string
	accents: Map<string, string>
	harmonies: Map<string, string>
	doubles: boolean
	mirrors: boolean
	echoes: boolean
	particles: string[]
	pairs: boolean
	shapes: RegExp
}

export type Family = Sounds<string[]> & { [Style in keyof Styles]: Styles[Style][] } & { length: number }

export type FamilySource = Sounds<string> & Record<keyof Styles, string> & { length: LengthId }

export type AssignParams = { positions: Float32Array; homes: Int32Array; seed: string }
