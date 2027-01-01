import type { Csr, CsrParams } from "@/shared/csr/types"

function build({ nodeCount, ends, edges }: CsrParams): Csr {
	const offset = new Int32Array(nodeCount + 1)
	for (const edge of edges) {
		offset[ends[2 * edge]! + 1]!++
		offset[ends[2 * edge + 1]! + 1]!++
	}
	for (let node = 0; node < nodeCount; node++) offset[node + 1]! += offset[node]!
	const cursor = offset.slice(0, nodeCount)
	const list = new Int32Array(edges.length * 2)
	const edgeOf = new Int32Array(edges.length * 2)
	for (const edge of edges) {
		const a = ends[2 * edge]!
		const b = ends[2 * edge + 1]!
		edgeOf[cursor[a]!] = edge
		list[cursor[a]!++] = b
		edgeOf[cursor[b]!] = edge
		list[cursor[b]!++] = a
	}
	return { offset, list, edge: edgeOf }
}

export const CSR = { build }
