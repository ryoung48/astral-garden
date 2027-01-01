import type { FindParams, UnionParams } from "@/shared/disjoint-set/types"

function create(count: number): Int32Array {
	return Int32Array.from({ length: count }, (_, node) => node)
}

function find({ parent, node }: FindParams): number {
	let root = node
	while (parent[root] !== root) root = parent[root]!
	let current = node
	while (parent[current] !== root) {
		const up = parent[current]!
		parent[current] = root
		current = up
	}
	return root
}

function union({ parent, a, b }: UnionParams): boolean {
	const from = find({ parent, node: a })
	const to = find({ parent, node: b })
	if (from === to) return false
	parent[from] = to
	return true
}

export const DISJOINT_SET = { create, find, union }
