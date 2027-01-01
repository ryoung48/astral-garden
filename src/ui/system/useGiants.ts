import { useEffect, useState } from "react"
import { ENTITIES } from "@/model/system/entities"
import type { System } from "@/model/system/types"
import { GIANTS } from "@/ui/art/giants"
import type { Giants } from "@/ui/art/giants/types"
import { GIANTS_WORKER } from "@/ui/workers/giants"

const NONE: Giants = new Map()

export function useGiants(system: System): Giants {
	const [giants, setGiants] = useState(NONE)

	useEffect(() => {
		const drawn = new Map<number, ImageBitmap>()
		let open = true
		for (let entity = system.stars.count; entity < ENTITIES.count(system); entity++) {
			const world = ENTITIES.worldOf({ system, entity })
			if (!GIANTS.is(world)) continue
			GIANTS_WORKER.draw(GIANTS.faceOf(world)).then(
				(bitmap) => {
					if (!open) return bitmap.close()
					drawn.set(entity, bitmap)
					setGiants(new Map(drawn))
				},
				(error) => console.error(error),
			)
		}
		return () => {
			open = false
			setGiants(NONE)
			for (const bitmap of drawn.values()) bitmap.close()
		}
	}, [system])

	return giants
}
