export type Lane = { at: number; half: number }

export type SpriteParams = { random: () => number; lanes: Lane[] }

export type DrawParams = { ctx: CanvasRenderingContext2D; sprite: HTMLCanvasElement; radius: number }
