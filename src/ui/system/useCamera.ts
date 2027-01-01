import { useCallback, useEffect, useRef, useState } from "react"
import { TOKENS } from "@/ui/components/tokens"
import type { Layout } from "@/ui/system/layout/types"
import type { Camera, CameraHandle, Size } from "@/ui/system/types"

const STYLE = TOKENS.system

function _home({ bounds }: Layout): Camera {
	return { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2, zoom: 1 }
}

function _fitUnit({ layout: { bounds }, size }: { layout: Layout; size: Size }): number {
	const { x, y } = STYLE.insetPx
	return Math.max((bounds.right - bounds.left) / Math.max(1, size.width - 2 * x), (bounds.bottom - bounds.top) / Math.max(1, size.height - 2 * y))
}

const _clamp = (zoom: number) => Math.max(1, Math.min(STYLE.zoomMax, zoom))

export function useCamera(layout: Layout): CameraHandle {
	const plot = useRef<HTMLDivElement>(null)
	const [size, setSize] = useState<Size>({ width: 0, height: 0 })
	const [camera, setCamera] = useState(() => _home(layout))
	const fit = _fitUnit({ layout, size })

	useEffect(() => {
		const observer = new ResizeObserver(([entry]) => setSize({ width: entry!.contentRect.width, height: entry!.contentRect.height }))
		observer.observe(plot.current!)
		return () => observer.disconnect()
	}, [])

	useEffect(() => {
		const element = plot.current!
		const zoomAt = (event: WheelEvent) => {
			event.preventDefault()
			const rect = element.getBoundingClientRect()
			const dx = event.clientX - rect.left - rect.width / 2
			const dy = event.clientY - rect.top - rect.height / 2
			setCamera((old) => {
				const zoom = _clamp(old.zoom * TOKENS.map.zoomStep ** -event.deltaY)
				const shift = fit / old.zoom - fit / zoom
				return { x: old.x + dx * shift, y: old.y + dy * shift, zoom }
			})
		}
		element.addEventListener("wheel", zoomAt, { passive: false })
		return () => element.removeEventListener("wheel", zoomAt)
	}, [fit])

	const zoomBy = useCallback((direction: 1 | -1) => setCamera((old) => ({ ...old, zoom: _clamp(old.zoom * STYLE.zoomStep ** direction) })), [])
	const pan = useCallback(
		({ x, y }: { x: number; y: number }) => setCamera((old) => ({ ...old, x: old.x - (x * fit) / old.zoom, y: old.y - (y * fit) / old.zoom })),
		[fit],
	)
	const focus = (entity: number) => {
		const span = 2 * STYLE.focusShare * layout.radius[entity]!
		setCamera({ x: layout.x[entity]!, y: layout.y[entity]!, zoom: _clamp((fit * Math.min(size.width, size.height)) / span) })
	}
	const reset = useCallback(() => setCamera(_home(layout)), [layout])

	return { plot, size, camera, unit: fit / camera.zoom, zoomBy, pan, focus, reset }
}
