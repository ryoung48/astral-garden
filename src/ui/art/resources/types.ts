export type YieldItem = { path: string; color: string; label: string; value: string; x: number; center: number }

export type YieldRow = { items: YieldItem[]; width: number }

export type DrawParams = { ctx: CanvasRenderingContext2D; row: YieldRow; x: number; y: number; font: string }

export type Entry = { path: string; color: string; label: string; amount: number; plain?: boolean }

export type RowParams = { amounts: ArrayLike<number>; score?: number }
