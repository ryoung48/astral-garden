import type { PASTA } from "@/model/pasta"

export type Word = (typeof PASTA.WORDS)[number]

export type WordParams = { kelvin: number; hottest: number; coldest: number }
