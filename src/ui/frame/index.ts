import type { Frame, FrameParams } from "@/ui/frame/types"

function measure({ stage, frame }: FrameParams): Frame {
	const outer = stage.getBoundingClientRect()
	const inner = frame.getBoundingClientRect()
	const width = Math.max(1, inner.width)
	const height = Math.max(1, inner.height)
	return { x: inner.left - outer.left + width / 2, y: inner.top - outer.top + height / 2, width, height }
}

export const FRAME = { measure }
