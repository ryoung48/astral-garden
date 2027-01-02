export type Tide = { entity: number; meters: number }

export type Quakes = { residual: number; flexing: number; tides: Tide[]; surge: number; impact: number; stress: number; regime: number; crust: number }

export type Heating = { residual: number; flexing: number; surge: number }
