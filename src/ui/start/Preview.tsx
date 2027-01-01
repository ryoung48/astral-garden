import { memo, useEffect, useRef } from "react"
import { PREVIEW_WORKER } from "@/ui/workers/preview"
import type { PreviewParams } from "@/ui/workers/preview/types"

const TYPING_DELAY_MS = 90

export const Preview = memo(({ shape, seed, compact }: PreviewParams) => {
	const ref = useRef<HTMLCanvasElement>(null)
	useEffect(() => {
		let stale = false
		const timer = window.setTimeout(
			async () => {
				const bitmap = await PREVIEW_WORKER.draw({ shape, seed, compact })
				const canvas = ref.current
				if (stale || !canvas) return
				canvas.width = bitmap.width
				canvas.height = bitmap.height
				canvas.getContext("bitmaprenderer")!.transferFromImageBitmap(bitmap)
			},
			compact ? 0 : TYPING_DELAY_MS,
		)
		return () => {
			stale = true
			window.clearTimeout(timer)
		}
	}, [shape, seed, compact])
	return <canvas ref={ref} />
})
