import { useEffect, useState } from "react"
import { ROCKS } from "@/ui/art/rocks"
import type { Atlas } from "@/ui/art/rocks/types"

export function useRocks(): Atlas {
	const [rocks, setRocks] = useState<Atlas>(null)
	useEffect(() => {
		let open = true
		ROCKS.atlas()
			.then((atlas) => open && setRocks(atlas))
			.catch((error) => console.error(error))
		return () => {
			open = false
		}
	}, [])
	return rocks
}
