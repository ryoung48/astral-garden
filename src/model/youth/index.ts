import type { Stage } from "@/model/youth/types"

const MILLION_YEARS = 1000
const FORMING_AGE = 0.002
const ROUNDING = 0.001

function _size(age: number): number {
	return Math.floor(age * MILLION_YEARS + ROUNDING)
}

function isForming({ age, protostar }: Omit<Stage, "primordial">): boolean {
	return protostar && _size(age) < _size(FORMING_AGE)
}

export const YOUTH = { FORMING_AGE, isForming }
