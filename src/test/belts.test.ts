import { expect, test } from "vitest"
import { ORBIT } from "@/model/orbit"
import { SYSTEM } from "@/model/system"
import { BELTS } from "@/model/system/belts"
import { ENTITIES } from "@/model/system/entities"

test("belts hold ice only past the snow line, where most are icy", () => {
	let broken = 0
	let cold = 0
	let icy = 0
	for (let index = 0; index < 1500; index++) {
		const system = SYSTEM.generate({ seed: "starreach", system: index })
		const { belts, stars } = system
		for (let belt = 0; belt < belts.count; belt++) {
			const kelvin = ORBIT.kelvin(ENTITIES.sunOf({ system, entity: stars.count + belts.body[belt]! }))
			if (belts.metal[belt]! + belts.stone[belt]! + belts.carbon[belt]! + belts.ice[belt]! > 100) broken++
			if (kelvin >= BELTS.SNOW_KELVIN !== (belts.ice[belt] === 0)) broken++
			if (kelvin >= BELTS.SNOW_KELVIN) continue
			cold++
			if (BELTS.isIcy({ belts, belt })) icy++
		}
	}
	expect(broken).toBe(0)
	expect(icy / cold).toBeGreaterThan(0.6)
})
