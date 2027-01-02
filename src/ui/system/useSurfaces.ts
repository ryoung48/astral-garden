import { useEffect, useRef, useState } from "react"
import { ENTITIES } from "@/model/system/entities"
import { RING_ART } from "@/ui/art/rings"
import { SURFACES } from "@/ui/art/surfaces"
import type { Globe, Surfaces } from "@/ui/art/surfaces/types"
import { LAYOUT } from "@/ui/system/layout"
import type { SurfacesParams } from "@/ui/system/types"
import { SURFACES_WORKER } from "@/ui/workers/surfaces"

const NONE: Surfaces = new Map()

export function useSurfaces({ system, layout, selected }: SurfacesParams): Surfaces {
	const wanted = useRef(selected)
	wanted.current = selected
	const [surfaces, setSurfaces] = useState(NONE)

	useEffect(() => {
		const drawn = new Map<number, Globe>()
		let open = true
		const waiting = Array.from({ length: layout.count }, (_, entity) => entity)
			.filter((entity) => !ENTITIES.isStar({ system, entity }) && !ENTITIES.isBelt({ system, entity }))
			.sort((a, b) => layout.radius[b]! - layout.radius[a]!)
		const draw = async () => {
			while (open && waiting.length > 0) {
				const [entity] = waiting.splice(Math.max(0, waiting.indexOf(wanted.current)), 1) as [number]
				const world = ENTITIES.worldOf({ system, entity })
				const light = LAYOUT.lightAngle({ system, layout, entity })
				const rings = ENTITIES.ringsOf({ system, entity })
				const params = SURFACES.request({ world, rings, light, radius: layout.radius[entity]! })
				const collision = ENTITIES.collisionOf({ system, entity })
				const impact = collision && SURFACES.impact({ collision, light, radius: layout.radius[entity]! })
				const surface = await SURFACES_WORKER.draw({ surface: params, impact })
				if (!open) return surface.close()
				drawn.set(entity, { surface, reach: impact?.reach ?? SURFACES.REACH, rings: rings && RING_ART.create({ rings, surface: params }) })
				setSurfaces(new Map(drawn))
			}
		}
		draw().catch((error) => console.error(error))
		return () => {
			open = false
			setSurfaces(NONE)
			for (const { surface } of drawn.values()) surface.close()
		}
	}, [system, layout])

	return surfaces
}
