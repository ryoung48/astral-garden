import { expect, test } from "vitest"
import { CATALOG } from "@/model/catalog"
import { CLAIM } from "@/model/claim"
import { GALAXY } from "@/model/galaxy"
import type { SizeId } from "@/model/galaxy/sizes/types"
import { LANGUAGE } from "@/model/language"
import { LANGUAGE_FAMILIES } from "@/model/language/families"
import { NAMING } from "@/model/naming"
import { SYSTEM } from "@/model/system"
import { ENTITIES } from "@/model/system/entities"
import { WORLD } from "@/model/world"

const seed = "starreach"
const build = (size: SizeId) => {
	const galaxy = GALAXY.generate({ seed, shape: "spiral_2", size })
	return { galaxy, naming: NAMING.create({ galaxy, seed }), world: WORLD.create({ galaxy, seed }) }
}
const { galaxy, naming, world } = build("huge")
const systems = Array.from({ length: galaxy.systemCount }, (_, system) => system)

test("every system has its own designation", () => {
	expect(new Set(systems.map((system) => CATALOG.designation({ catalog: naming.catalog, system }))).size).toBe(systems.length)
})

test("a system keeps its designation until a nation owns it, then keeps its name", () => {
	const target = world.target[0]!
	expect(NAMING.system({ naming, snapshot: world, system: target })).toBe(CATALOG.designation({ catalog: naming.catalog, system: target }))
	WORLD.advance({ world, days: CLAIM.totalDays(CLAIM.MAX_BODIES) })
	const name = NAMING.system({ naming, snapshot: world, system: target })
	expect(name).not.toMatch(/\d/)
	WORLD.advance({ world, days: 200_000 })
	expect(world.logged).toBe(systems.length)
	expect(NAMING.system({ naming, snapshot: world, system: target })).toBe(name)
	expect(new Set(systems.map((system) => NAMING.system({ naming, snapshot: world, system }))).size).toBe(systems.length)
})

test("a name does not depend on which names were read first", () => {
	const again = NAMING.create({ galaxy, seed })
	const names = systems.map((system) => NAMING.system({ naming, snapshot: world, system }))
	for (const system of systems.toReversed()) expect(NAMING.system({ naming: again, snapshot: world, system })).toBe(names[system])
})

test("bodies get their own names once a nation owns the system", () => {
	const fresh = WORLD.create({ galaxy, seed })
	const target = fresh.target[0]!
	const bodies = SYSTEM.generate({ seed, system: target, capital: true })
	const named = (snapshot: typeof fresh) => {
		const place = { naming, snapshot, system: target }
		return NAMING.bodies({ naming, nation: NAMING.claimant(place), system: target, title: NAMING.system(place), bodies })
	}
	expect(named(fresh)).toBe(bodies)
	WORLD.advance({ world: fresh, days: CLAIM.totalDays(CLAIM.MAX_BODIES) })
	const { names } = named(fresh)
	expect(names).toHaveLength(ENTITIES.count(bodies))
	expect(names![0]).toBe(NAMING.system({ naming, snapshot: fresh, system: target }))
	expect(new Set(names).size).toBe(names!.length)
	expect(named(fresh).names).toEqual(names)
})

test("every language can name its nation and a hundred systems", () => {
	const taken = new Set<string>()
	for (const family of LANGUAGE_FAMILIES.FAMILIES.keys()) {
		for (let nation = 0; nation < 2; nation++) {
			const language = LANGUAGE.create({ seed, nation: family * 2 + nation, family, peers: 8, share: nation })
			expect(LANGUAGE.realm({ language, taken })).toBeTruthy()
			expect(LANGUAGE.word({ language, index: 100 })).toBeTruthy()
		}
	}
})

const trigrams = (word: string) => Array.from({ length: word.length }, (_, at) => `^${word.toLowerCase()}$`.slice(at, at + 3))

test("an unseen name can be traced to its language", () => {
	const known = 30
	const unseen = 30
	const languages = Array.from(LANGUAGE_FAMILIES.FAMILIES.keys(), (family) => LANGUAGE.create({ seed, nation: family, family, peers: 1, share: 0 }))
	const counts = languages.map((language) => {
		const seen = new Map<string, number>()
		for (let index = 0; index < known; index++) for (const part of trigrams(LANGUAGE.word({ language, index }))) seen.set(part, (seen.get(part) ?? 0) + 1)
		return seen
	})
	const score = (word: string, seen: Map<string, number>) => trigrams(word).reduce((sum, part) => sum + Math.log((seen.get(part) ?? 0) + 0.1), 0)
	let traced = 0
	for (const [nation, language] of languages.entries()) {
		for (let index = known; index < known + unseen; index++) {
			const scores = counts.map((seen) => score(LANGUAGE.word({ language, index }), seen))
			if (scores.indexOf(Math.max(...scores)) === nation) traced++
		}
	}
	expect(traced / (unseen * languages.length)).toBeGreaterThan(0.95)
})

test("languages differ in length, stops and accents", () => {
	const average = (words: string[]) => words.join("").length / words.length
	const spoken = naming.languages.map((language) => Array.from({ length: 50 }, (_, index) => LANGUAGE.word({ language, index })))
	const lengths = spoken.map(average)
	expect(Math.max(...lengths) - Math.min(...lengths)).toBeGreaterThan(3)
	expect(spoken.some((words) => words.some((word) => word.includes("'")))).toBe(true)
	expect(spoken.some((words) => words.some((word) => word.includes("-")))).toBe(true)
	const accented = spoken.filter((words) => words.some((word) => /[^a-z' -]/i.test(word))).length
	expect(accented).toBeGreaterThan(0)
	expect(accented).toBeLessThan(spoken.length)
})

test("each style shows in the languages that have it and in no others", () => {
	const plain = (word: string) =>
		word
			.toLowerCase()
			.replace(/[áàâåā]/g, "a")
			.replace(/[úùûū]/g, "u")
			.replace(/[óòôō]/g, "o")
	const doubled = /([b-df-hj-np-tv-xz])\1/
	const broken: string[] = []
	for (const family of LANGUAGE_FAMILIES.FAMILIES.keys()) {
		for (let nation = 0; nation < 12; nation++) {
			const language = LANGUAGE.create({ seed, nation: family * 12 + nation, family, peers: 1, share: 0 })
			const words = Array.from({ length: 50 }, (_, index) => plain(LANGUAGE.word({ language, index })))
			const named = [...words, plain(LANGUAGE.realm({ language, taken: new Set() }))]
			const { doubles, mirrors, echoes, harmonies, pairs, particles, shapes } = language.style
			const check = (style: string, holds: boolean) => holds || broken.push(`${style} ${family}: ${named.slice(0, 8).join(", ")}`)
			if (mirrors)
				check(
					"mirrors",
					named.every((word) => word === [...word].reverse().join("")),
				)
			if (echoes)
				check(
					"echoes",
					named.every(
						(word) =>
							new Set(
								word
									.split(/[ ']/)
									.at(-1)!
									.match(/[aeiou]/g),
							).size === 1,
					),
				)
			check("doubles", named.some((word) => doubled.test(word)) === doubles)
			check("parts", words.some((word) => word.includes(" ")) === (pairs || particles.some((particle) => particle.endsWith(" "))))
			check(
				"particles",
				particles.every((particle) => words.some((word) => word.startsWith(particle.toLowerCase()))),
			)
			check(
				"shape",
				named.every((word) => shapes.test(word)),
			)
			if (harmonies.size > 0) check("harmony", !named.some((word) => /[aou]/.test(word) && /[eiäöü]/.test(word)))
		}
	}
	expect(broken).toEqual([])
})

test("every default galaxy mixes earthly and invented languages evenly", () => {
	const invented = Array.from(LANGUAGE_FAMILIES.assign({ ...galaxy, seed })).filter(LANGUAGE_FAMILIES.isInvented).length
	expect(invented).toBe(galaxy.homes.length / 2)
})
