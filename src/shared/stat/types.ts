export type StatInput = { label: string; value: string }

export type Stat = { label: string; value: string; inputs: StatInput[]; note?: string; related?: Stat[] }

export type FoldParams = { stat: Stat; related: Stat[] }
