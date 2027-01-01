import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { TOKENS } from "@/ui/components/tokens"
import { FRAME } from "@/ui/frame"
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
	const frame = useRef<HTMLDivElement>(null)
	const [size, setSize] = useState<Size>({ width: 0, height: 0 })
	const [camera, setCamera] = useState(() => _home(layout))
	const [free, setFree] = useState({ x: 0, y: 0, width: 0, height: 0 })
	const fit = _fitUnit({ layout, size: free })

	useEffect(() => {
		const stage = plot.current!
		const observer = new ResizeObserver(() => {
			setSize({ width: stage.clientWidth, height: stage.clientHeight })
			setFree(FRAME.measure({ stage, frame: frame.current! }))
		})
		observer.observe(stage)
		observer.observe(frame.current!)
		return () => observer.disconnect()
	}, [])

	useEffect(() => {
		const element = plot.current!
		const zoomAt = (event: WheelEvent) => {
			event.preventDefault()
			const rect = element.getBoundingClientRect()
			const dx = event.clientX - rect.left - free.x
			const dy = event.clientY - rect.top - free.y
			setCamera((old) => {
				const zoom = _clamp(old.zoom * TOKENS.map.zoomStep ** -event.deltaY)
				const shift = fit / old.zoom - fit / zoom
				return { x: old.x + dx * shift, y: old.y + dy * shift, zoom }
			})
		}
		element.addEventListener("wheel", zoomAt, { passive: false })
		return () => element.removeEventListener("wheel", zoomAt)
	}, [fit, free])

	const zoomBy = useCallback((direction: 1 | -1) => setCamera((old) => ({ ...old, zoom: _clamp(old.zoom * STYLE.zoomStep ** direction) })), [])
	const pan = useCallback(
		({ x, y }: { x: number; y: number }) => setCamera((old) => ({ ...old, x: old.x - (x * fit) / old.zoom, y: old.y - (y * fit) / old.zoom })),
		[fit],
	)
	const focus = (entity: number) => {
		const span = 2 * STYLE.focusShare * layout.radius[entity]!
		setCamera({ x: layout.x[entity]!, y: layout.y[entity]!, zoom: _clamp((fit * Math.min(free.width, free.height)) / span) })
	}
	const reset = useCallback(() => setCamera(_home(layout)), [layout])

	const unit = fit / camera.zoom
	const eye = useMemo(
		() => ({ x: camera.x + (size.width / 2 - free.x) * unit, y: camera.y + (size.height / 2 - free.y) * unit, zoom: camera.zoom }),
		[camera, size, free, unit],
	)

	return { plot, frame, size, camera, eye, unit, zoomBy, pan, focus, reset }
}
