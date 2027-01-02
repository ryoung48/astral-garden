import type { Stars } from "@/model/star/types"
import type { Belts } from "@/model/system/belts/types"
import type { Bodies } from "@/model/system/bodies/types"
import type { Moons } from "@/model/system/moons/types"
import type { Regions } from "@/model/system/regions/types"

export type System = { stars: Stars; regions: Regions; bodies: Bodies; belts: Belts; moons: Moons; names?: string[] }
