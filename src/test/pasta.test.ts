import { expect, test } from "vitest"
import { PASTA } from "@/model/pasta"

test("temperature words follow the average and the seasons", () => {
	expect(PASTA.word({ kelvin: 288, hottest: 308, coldest: 261 })).toBe("temperate")
	expect(PASTA.word({ kelvin: 300, hottest: 305, coldest: 295 })).toBe("tropical")
	expect(PASTA.word({ kelvin: 240, hottest: 260, coldest: 220 })).toBe("frozen")
	expect(PASTA.word({ kelvin: 300, hottest: 340, coldest: 250 })).toBe("hyperseasonal")
	expect(PASTA.word({ kelvin: 737, hottest: 740, coldest: 735 })).toBe("scorching")
})
