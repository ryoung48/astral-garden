const GLOW = ["#5a1206", "#d63a0a", "#ff8a1e", "#fff0b0"]
const SEAS = { water: ["#3f8fa0", "#1f5f86", "#103a63", "#081f3f"], teal: ["#7fb0ae", "#4b8896", "#2d5f74", "#17394c"] }
const FROZEN = { snow: ["#a9bccb", "#dbe6ec", "#f6fafb"], ice: ["#3f6f8e", "#8fb4c9", "#dcebf2"], tholin: ["#c9a58c"] }
const EARTH = ["#2f4d22", "#5d6b33", "#a88a55", "#c9a871", "#6f6a50", "#8d8272"]
const BARE = { clouds: 0, air: null }
const AIRLESS = { cover: [0, 0] }

const SMOOTH = { lanes: [0, 0.12], murk: [0.5, 0.85], broken: [0, 0], gale: [0, 0] }
const LANED = { lanes: [0.35, 0.6], murk: [0.1, 0.35], broken: [0, 0], gale: [0, 0] }
const BROKEN = { lanes: [0.2, 0.45], murk: [0, 0.1], broken: [0.75, 1], gale: [0, 0] }
const STORMY = { lanes: [0.25, 0.45], murk: [0.1, 0.35], broken: [0, 0], gale: [0.26, 0.42] }

export const LIQUID_TOKENS = {
	ammonia: {
		color: "#7d8fb0",
		air: "#d9d2bd",
		cloud: "#e6ddc8",
		ramp: ["#5c5648", "#7f735c", "#a08f72", "#bfae90", "#8c8678", "#6e655c"],
		water: ["#a9b4cc", "#7888b0", "#50608e", "#303c66"],
		snow: ["#b4b0b8", "#dcd8da", "#f7f4f0"],
		ice: ["#6a7498", "#aab2c8", "#e6e6ec"],
	},
	methane: {
		color: "#6b4426",
		air: "#dc9a4e",
		cloud: "#e2b37c",
		ramp: ["#4a3524", "#6e4e30", "#946a40", "#b88a58", "#8a7460", "#5e4a3c"],
		water: ["#8a5c32", "#5c3a20", "#3a2415", "#20140c"],
		snow: ["#b89c86", "#dcc4ae", "#f4e6d6"],
		ice: ["#7c5a44", "#b8937a", "#e8d2be"],
	},
	sulfur: {
		color: "#a8903a",
		air: "#dcc872",
		cloud: "#e8dca4",
		ramp: ["#5a4a24", "#84702e", "#aa9444", "#ccb868", "#8c8464", "#665a40"],
		water: ["#c2aa4c", "#98802e", "#6a561c", "#443610"],
		snow: ["#bcb48c", "#e0d8ae", "#f8f4da"],
		ice: ["#8c8450", "#c0b684", "#ece6c4"],
	},
	chlorine: {
		color: "#84a04a",
		air: "#bcd07a",
		cloud: "#dce4b4",
		ramp: ["#4c5230", "#70763e", "#949a58", "#b6ba7c", "#848868", "#5e6044"],
		water: ["#a4bc62", "#74943e", "#4c6a26", "#2e4416"],
		snow: ["#aebc98", "#d4deba", "#f2f6e0"],
		ice: ["#748c54", "#aabe8a", "#e0eac8"],
	},
}

export const PLANET_TOKENS = {
	"asteroid belt": { kind: "rocky", relief: 0, ...BARE, dials: {}, colors: {}, looks: [{ color: "#8a7d70", ramp: [] }] },
	rockball: {
		kind: "rocky",
		relief: 0.1,
		...BARE,
		dials: { ...AIRLESS, pits: [0.22, 0.4], wear: [0.5, 0.75], plains: [0.1, 0.9] },
		colors: { stain: ["#000000"] },
		looks: [
			{ color: "#928a80", ramp: ["#4a4440", "#6f6760", "#928a80", "#b3aba0", "#d9d3c8"] },
			{ color: "#8b7a6c", ramp: ["#3f3632", "#665850", "#8b7a6c", "#ab9a88", "#cfc2b0"] },
			{ color: "#8f6a56", ramp: ["#45302a", "#6d4d40", "#8f6a56", "#b08a72", "#d0b098"] },
			{ color: "#85888c", ramp: ["#3c3e42", "#5f6266", "#85888c", "#a6a9ac", "#cfd1d2"] },
			{ color: "#8f8768", ramp: ["#45412f", "#6b654a", "#8f8768", "#b0a888", "#d4cdb0"] },
		],
	},
	snowball: {
		kind: "icy",
		relief: 0.1,
		...BARE,
		dials: { ...AIRLESS, pits: [0.08, 0.2], wear: [0.8, 1], cracks: [0.2, 0.9] },
		colors: {},
		looks: [
			{ color: "#cfdde5", stain: ["#8a6a55"], ramp: ["#a5bccb", "#cfdde5", "#f1f6f8"] },
			{ color: "#bdd3df", stain: ["#557894"], ramp: ["#8fabbf", "#bdd3df", "#e6f0f5"] },
			{ color: "#dcd9d2", stain: ["#8d7f74"], ramp: ["#aca8a2", "#dcd9d2", "#f6f4ef"] },
			{ color: "#c4dad6", stain: ["#4f7f80"], ramp: ["#93b3b0", "#c4dad6", "#eaf5f2"] },
		],
	},
	meltball: {
		kind: "molten",
		relief: 0.08,
		clouds: 0,
		air: { color: "#ff6a2a", depth: 0.5 },
		dials: { ...AIRLESS, pits: [0, 0], wear: [1, 1], scale: [2.6, 3.8], heat: [0.6, 0.85], lakes: [0.8, 1] },
		colors: { glow: GLOW },
		looks: [
			{ color: "#b8481a", ramp: ["#1e0e0a", "#3a1a10", "#5a2a18"] },
			{ color: "#b04a20", ramp: ["#1a1210", "#33221c", "#4f362c"] },
		],
	},
	hebean: {
		kind: "volcanic",
		relief: 0.1,
		clouds: 0,
		air: { color: "#c9b48c", depth: 0.25 },
		dials: { ...AIRLESS, vents: [0.1, 0.3] },
		colors: { glow: GLOW },
		looks: [
			{ color: "#c2ab62", flow: ["#40382c"], stain: ["#a8502a"], ramp: ["#8a7238", "#b59a52", "#d4c07a", "#ece2b4"] },
			{ color: "#74706c", flow: ["#242427"], stain: ["#a39a8c"], ramp: ["#45433f", "#66625d", "#8a857d", "#b0aaa0"] },
			{ color: "#8f5f42", flow: ["#2e2322"], stain: ["#c9a25a"], ramp: ["#573527", "#80523a", "#a67453", "#c99c78"] },
			{ color: "#b9b5a2", flow: ["#4a4844"], stain: ["#c08a4a"], ramp: ["#858272", "#aba794", "#cdc9b6", "#ecebdf"] },
			{ color: "#8a7f5c", flow: ["#2f2c28"], stain: ["#8f4a30"], ramp: ["#534b35", "#776d4e", "#9c916c", "#c4ba94"] },
		],
	},
	"geo-tidal": {
		kind: "living",
		relief: 0.1,
		clouds: 0.75,
		air: { color: "#a9c4d6", depth: 0.6 },
		dials: {
			cover: [0.35, 0.5],
			scale: [1.2, 1.8],
			bare: [0.42, 0.55],
			gather: [0, 0.3],
			dry: [0.45, 0.7],
		},
		colors: { ...FROZEN, stain: ["#000000"] },
		looks: [
			{ color: "#7c9aa6", water: SEAS.teal, ramp: ["#6b6a4a", "#927a4a", "#b08550", "#c79d66", "#9a9684", "#6f5a48"] },
			{ color: "#8a9a8c", water: SEAS.teal, ramp: ["#55603c", "#7d7f4c", "#a08a5a", "#bfa878", "#8f9080", "#675a4c"] },
		],
	},
	stygian: {
		kind: "rocky",
		relief: 0.1,
		...BARE,
		dials: { ...AIRLESS, pits: [0.25, 0.38], wear: [0.45, 0.7], plains: [0.1, 0.6] },
		colors: { stain: ["#000000"] },
		looks: [
			{ color: "#433a3b", ramp: ["#1a1617", "#2c2627", "#433a3b", "#5a4f4f", "#776a68"] },
			{ color: "#3e3c42", ramp: ["#17161a", "#29282d", "#3e3c42", "#55535a", "#72707a"] },
		],
	},
	arid: {
		kind: "living",
		relief: 0.12,
		clouds: 0.5,
		air: { color: "#e0b98a", depth: 0.6 },
		dials: { cover: [0.16, 0.34], scale: [1, 1.6], bare: [0.18, 0.34], gather: [0, 0.5], dry: [0.75, 1] },
		colors: { ...FROZEN, water: SEAS.water, stain: ["#000000"] },
		looks: [
			{ color: "#c0935c", ramp: ["#7a5a38", "#a97a48", "#c99a5f", "#dcb67c", "#b08d68", "#7d5638"] },
			{ color: "#b0714a", ramp: ["#6b3f2a", "#94573a", "#b5724a", "#d09468", "#9c7058", "#5e3a2c"] },
			{ color: "#b8a078", ramp: ["#77684c", "#9c8a64", "#bca67e", "#d8c6a0", "#a59a80", "#74644e"] },
		],
		frozen: { color: "#b39a8b" },
	},
	oceanic: {
		kind: "living",
		relief: 0.11,
		clouds: 0.95,
		air: { color: "#7db4ff", depth: 0.9 },
		dials: { cover: [0.42, 0.6], scale: [1.8, 2.6], bare: [0.42, 0.55], gather: [0, 0.1], dry: [0.3, 0.55] },
		colors: { ...FROZEN, ramp: EARTH, stain: ["#000000"] },
		looks: [
			{ color: "#1f5f86", water: SEAS.water },
			{ color: "#22708a", water: ["#52a7a8", "#237a92", "#125070", "#092c46"] },
			{ color: "#25528a", water: ["#4b86ac", "#2a5f96", "#16386c", "#0a1e44"] },
		],
		frozen: { color: "#a3c3d4" },
	},
	tectonic: {
		kind: "living",
		relief: 0.11,
		clouds: 0.92,
		air: { color: "#7db4ff", depth: 0.9 },
		dials: { cover: [0.38, 0.55], scale: [0.9, 1.5], bare: [0.42, 0.55], gather: [0, 0.6], dry: [0.3, 0.6] },
		colors: { ...FROZEN, water: SEAS.water, stain: ["#000000"] },
		looks: [
			{ color: "#3d6e78", ramp: EARTH },
			{ color: "#476f6a", ramp: ["#3c5a2a", "#6f7a3c", "#b0935c", "#d0b27c", "#747058", "#8a8074"] },
			{ color: "#4a6470", ramp: ["#3f4a2c", "#6a5f3a", "#a67a4c", "#c99868", "#706550", "#85705f"] },
		],
		frozen: { color: "#cddbe3" },
	},
	telluric: {
		kind: "veil",
		relief: 0.015,
		clouds: 0,
		air: { color: "#f2dca8", depth: 1 },
		dials: { ...AIRLESS, scale: [1.3, 2], stretch: [2, 3.2], fold: [0.6, 1] },
		colors: { stain: ["#000000"], glow: GLOW },
		looks: [
			{ color: "#dfc187", ramp: ["#9a7440", "#c29a5c", "#dfc187", "#f4e4ba"] },
			{ color: "#d9b98f", ramp: ["#8f6444", "#ba8c62", "#d9b98f", "#f2dfc2"] },
			{ color: "#d6cb8c", ramp: ["#8f8244", "#b9ab62", "#d6cb8c", "#f0eac0"] },
		],
		bands: [
			{
				above: 560,
				looks: [
					{ color: "#9c4a30", ramp: ["#4a1c12", "#74301e", "#9c4a30", "#c07050", "#dca084"] },
					{ color: "#a65a3e", ramp: ["#52221a", "#803c2a", "#a65a3e", "#c47e5c", "#e2b090"] },
				],
			},
			{
				above: 344,
				looks: [
					{ color: "#c88c44", ramp: ["#7a4a1c", "#a66a2c", "#c88c44", "#e0b06c", "#f2d4a0"] },
					{ color: "#cc9058", ramp: ["#84502a", "#ae7040", "#cc9058", "#e2b27c", "#f4d6ae"] },
				],
			},
		],
	},
	acheronian: {
		kind: "molten",
		relief: 0.1,
		...BARE,
		dials: { ...AIRLESS, pits: [0.18, 0.3], wear: [0.5, 0.8], scale: [2, 3], heat: [0.2, 0.36], lakes: [0.2, 0.6] },
		colors: { glow: GLOW },
		looks: [
			{ color: "#5a3a30", ramp: ["#241815", "#3e2b26", "#5d443b"] },
			{ color: "#4f4440", ramp: ["#211d1b", "#3a3330", "#574d48"] },
		],
	},
	helian: {
		kind: "envelope",
		relief: 0.02,
		clouds: 0,
		air: { color: "#a8e0ea", depth: 1.1 },
		dials: { ...AIRLESS },
		colors: { glow: GLOW },
		looks: [],
		bands: [
			{
				above: 800,
				patterns: [SMOOTH, LANED, LANED, LANED, STORMY],
				looks: [
					{ color: "#4a403c", air: "#a0603c", stain: ["#241c1a"], ramp: ["#1e1816", "#332b28", "#4a403c", "#685a52", "#8a7a6e"] },
					{ color: "#5a3c38", air: "#b0583c", stain: ["#2c1816"], ramp: ["#261614", "#402826", "#5a3c38", "#7c5850", "#a07c70"] },
					{ color: "#44464e", air: "#9a6a5a", stain: ["#1e2026"], ramp: ["#191a1f", "#2e3036", "#44464e", "#62646c", "#868890"] },
				],
			},
			{
				above: 344,
				patterns: [SMOOTH, SMOOTH, SMOOTH, SMOOTH, LANED],
				looks: [
					{ color: "#d4b48c", air: "#ecd2ac", stain: ["#a88058"], ramp: ["#b08c64", "#c4a27a", "#d4b48c", "#e2c8a4", "#eedcc0"] },
					{ color: "#e0ac8c", air: "#f4ccb0", stain: ["#b87858"], ramp: ["#bc8464", "#d09878", "#e0ac8c", "#ecc2a8", "#f6d8c6"] },
					{ color: "#d0a058", air: "#ecc88c", stain: ["#98682c"], ramp: ["#a47838", "#bc8c48", "#d0a058", "#deb87c", "#ecd0a4"] },
					{ color: "#b8a48c", air: "#d8c8b0", stain: ["#80705c"], ramp: ["#90806c", "#a4927c", "#b8a48c", "#ccbca6", "#e0d4c2"] },
					{ color: "#c8b0a8", air: "#e6d0c8", stain: ["#947870"], ramp: ["#a48c84", "#b89e96", "#c8b0a8", "#d8c4be", "#e8dad6"] },
				],
			},
			{
				above: 232,
				patterns: [BROKEN, BROKEN, BROKEN, BROKEN, LANED, STORMY],
				looks: [
					{ color: "#9cbcd8", air: "#b4d8f4", stain: ["#3c6898"], ramp: ["#2c5c94", "#5484b4", "#9cbcd8", "#d4e2ec", "#fafcfc"] },
					{ color: "#98c4cc", air: "#b4e4ec", stain: ["#30707c"], ramp: ["#24687c", "#4c94a0", "#98c4cc", "#d0e6e8", "#f8fcfa"] },
					{ color: "#a4acd0", air: "#c0ccf4", stain: ["#485088"], ramp: ["#38448c", "#6470ac", "#a4acd0", "#d4d8ea", "#fafafc"] },
					{ color: "#b8c4c4", air: "#d4e8e8", stain: ["#587480"], ramp: ["#48687c", "#7c98a4", "#b8c4c4", "#dce4e2", "#fcfcf8"] },
				],
			},
			{
				above: 150,
				patterns: [LANED, LANED, SMOOTH, SMOOTH, BROKEN, STORMY],
				looks: [
					{ color: "#94ccbc", air: "#b8ecdc", stain: ["#4c9484"], ramp: ["#5ca090", "#78b8a8", "#94ccbc", "#b4dece", "#d8f0e4"] },
					{ color: "#84c0cc", air: "#ace4ec", stain: ["#3c8494"], ramp: ["#4c94a4", "#68acbc", "#84c0cc", "#a8d6dc", "#d0ecec"] },
					{ color: "#98c0e0", air: "#c0e0f8", stain: ["#4c7ca8"], ramp: ["#5888b0", "#78a4c8", "#98c0e0", "#b8d6ec", "#dcecf6"] },
					{ color: "#a8b4dc", air: "#c8d4f8", stain: ["#6470a8"], ramp: ["#707cb4", "#8c98c8", "#a8b4dc", "#c4cee8", "#e2e8f4"] },
				],
			},
			{
				above: 80,
				patterns: [LANED, LANED, LANED, SMOOTH, SMOOTH, STORMY, STORMY],
				looks: [
					{ color: "#4c9cb0", air: "#88d4e4", stain: ["#1c5c74"], ramp: ["#246c84", "#38849c", "#4c9cb0", "#74b8c6", "#a8d8de"] },
					{ color: "#4484c0", air: "#84bcf0", stain: ["#18488c"], ramp: ["#205498", "#306cac", "#4484c0", "#70a4d4", "#a8cce8"] },
					{ color: "#3c9898", air: "#7cd4d0", stain: ["#145858"], ramp: ["#1c6868", "#2c8080", "#3c9898", "#64b4b0", "#9cd6d0"] },
					{ color: "#6c8cc8", air: "#a0c0f4", stain: ["#30508c"], ramp: ["#3c5c9c", "#5474b4", "#6c8cc8", "#90acda", "#bcd0ec"] },
				],
			},
			{
				above: 0,
				patterns: [LANED, LANED, LANED, SMOOTH, SMOOTH, STORMY, STORMY],
				looks: [
					{ color: "#3464b4", air: "#6c9cec", stain: ["#102c74"], ramp: ["#143480", "#244c9c", "#3464b4", "#5c88cc", "#94b4e4"] },
					{ color: "#98d0d4", air: "#bcecf0", stain: ["#609ca8"], ramp: ["#74b0b8", "#88c2c8", "#98d0d4", "#b0dee0", "#ccecec"] },
					{ color: "#2c7494", air: "#64b0d0", stain: ["#0c3c54"], ramp: ["#124860", "#1e5e7a", "#2c7494", "#5094b0", "#88bcd0"] },
					{ color: "#2c5484", air: "#6494c8", stain: ["#0c2848"], ramp: ["#122f54", "#1e426c", "#2c5484", "#4c78a4", "#84a8c8"] },
				],
			},
		],
	},
	panthalassic: {
		kind: "living",
		relief: 0.03,
		clouds: 1,
		air: { color: "#8cc0ff", depth: 1.2 },
		dials: { cover: [0.45, 0.7], scale: [0.8, 1.2], bare: [0.42, 0.55], gather: [0, 0], dry: [0.5, 0.5] },
		colors: { ...FROZEN, ramp: EARTH, stain: ["#000000"] },
		looks: [
			{ color: "#17567f", water: ["#1d6a93", "#17567f", "#0f3f69", "#092a4d"] },
			{ color: "#1a6a78", water: ["#2a8a94", "#1a6a78", "#0f4a5c", "#083040"] },
			{ color: "#26488a", water: ["#3864a8", "#26488a", "#17306a", "#0c1c48"] },
		],
	},
	asphodelian: {
		kind: "veil",
		relief: 0.04,
		clouds: 0,
		air: { color: "#c9a8b8", depth: 0.8 },
		dials: { ...AIRLESS, scale: [1.5, 2.2], stretch: [1.4, 2.4], fold: [0.8, 1.3] },
		colors: { stain: ["#000000"], glow: GLOW },
		looks: [
			{ color: "#8d7080", ramp: ["#4a3a46", "#74596a", "#9c7f8c", "#c9b1b4"] },
			{ color: "#80706a", ramp: ["#423834", "#6a5a54", "#92807a", "#c0b0a8"] },
		],
	},
	jovian: {
		kind: "banded",
		relief: 0.03,
		clouds: 0,
		air: { color: "#e8dcc8", depth: 0.35 },
		dials: { ...AIRLESS, bands: [4, 9], churn: [0.5, 1.4], storms: [0, 0.9] },
		colors: { glow: GLOW },
		looks: [],
		bands: [
			{
				above: 800,
				looks: [
					{ color: "#453430", stain: ["#5a2a2c"], ramp: ["#17120f", "#2c211d", "#453430", "#64504a", "#8c766c"] },
					{ color: "#2c3850", stain: ["#3a2c5c"], ramp: ["#0e1220", "#1a2236", "#2c3850", "#465670", "#6c7e94"] },
					{ color: "#5a2e28", stain: ["#6a2418"], ramp: ["#1e0f0e", "#3a1c19", "#5a2e28", "#7e4a3e", "#a87464"] },
					{ color: "#423e34", stain: ["#4a3a20"], ramp: ["#161512", "#2a2822", "#423e34", "#605a4c", "#8a8270"] },
					{ color: "#46304a", stain: ["#5a2050"], ramp: ["#180f1a", "#2c1c30", "#46304a", "#66496a", "#907290"] },
					{ color: "#1f4cae", stain: ["#142c7a"], ramp: ["#0a1a52", "#12307e", "#1f4cae", "#3c72cc", "#7ca6e0"] },
				],
			},
			{
				above: 344,
				looks: [
					{ color: "#5c9cd4", stain: ["#3a78bc"], ramp: ["#2f6cb0", "#4484c4", "#5c9cd4", "#7cb4e0", "#a8d0ec"] },
					{ color: "#4c88c8", stain: ["#2c62ac"], ramp: ["#24569c", "#366eb4", "#4c88c8", "#6ca2d6", "#98c2e6"] },
					{ color: "#70b0d4", stain: ["#4890c0"], ramp: ["#3c86b4", "#549cc6", "#70b0d4", "#92c6e0", "#bcdcec"] },
				],
			},
			{
				above: 232,
				looks: [
					{ color: "#ccd7dc", stain: ["#a8b8c4"], ramp: ["#8fa3b2", "#b0c0ca", "#ccd7dc", "#e2e8ea", "#f7f8f6"] },
					{ color: "#3f74bc", stain: ["#244a8c"], ramp: ["#16336a", "#25529a", "#3f74bc", "#74a0d4", "#c4d8ec"] },
					{ color: "#7cb2b8", stain: ["#3c8a94"], ramp: ["#2c6674", "#4c8c98", "#7cb2b8", "#b0d2d2", "#e8f4f0"] },
					{ color: "#d6ccbe", stain: ["#b89a78"], ramp: ["#9a8a7c", "#bcaea0", "#d6ccbe", "#e8e2d6", "#faf6ee"] },
					{ color: "#7890b0", stain: ["#35507c"], ramp: ["#2a4066", "#4a6690", "#7890b0", "#acbcd0", "#e4eaf0"] },
				],
			},
			{
				above: 150,
				looks: [
					{ color: "#dad7d0", stain: ["#c0b8a8"], ramp: ["#a8a49c", "#c4c0b8", "#dad7d0", "#ebe9e4", "#fafaf7"] },
					{ color: "#d2d8dc", stain: ["#b4bcc4"], ramp: ["#9ca6ae", "#bac2c8", "#d2d8dc", "#e6eaec", "#f8fafa"] },
					{ color: "#e0d8c4", stain: ["#ccb894"], ramp: ["#b0a488", "#ccc2a8", "#e0d8c4", "#eee9dc", "#fbf9f2"] },
				],
			},
			{
				above: 80,
				looks: [
					{ color: "#cfa882", stain: ["#a8552e"], ramp: ["#6e4a34", "#a8764e", "#cfa882", "#e6d2b4", "#f4ead8"] },
					{ color: "#d8c090", stain: ["#b08a50"], ramp: ["#94784c", "#bc9c68", "#d8c090", "#ead9b2", "#f6edd4"] },
					{ color: "#c48a5a", stain: ["#8a3420"], ramp: ["#5c2e1e", "#945434", "#c48a5a", "#e0b98a", "#f6e2c0"] },
					{ color: "#a89e94", stain: ["#8a5a3c"], ramp: ["#4f4842", "#7d736a", "#a89e94", "#cdc5ba", "#eee9e0"] },
					{ color: "#c8b690", stain: ["#b87c4c"], ramp: ["#7c6a50", "#a8946e", "#c8b690", "#e0d4b4", "#f4eeda"] },
				],
			},
			{
				above: 0,
				looks: [
					{ color: "#a4d0d4", stain: ["#7cb4c0"], ramp: ["#6ca4b0", "#88bcc4", "#a4d0d4", "#c0e0e0", "#dcf0ee"] },
					{ color: "#8cbccf", stain: ["#5c94b8"], ramp: ["#5088a8", "#6ca2bc", "#8cbccf", "#b0d4de", "#d8ecf0"] },
					{ color: "#7eacd0", stain: ["#4c7cb8"], ramp: ["#4474ac", "#5e90c0", "#7eacd0", "#a4c8e0", "#d0e4f0"] },
				],
			},
		],
	},
	chthonian: {
		kind: "molten",
		relief: 0.1,
		...BARE,
		dials: { ...AIRLESS, pits: [0.1, 0.22], wear: [0.6, 0.8], scale: [1.5, 2.2], heat: [0.34, 0.5], lakes: [0.3, 0.7] },
		colors: { glow: GLOW },
		looks: [
			{ color: "#54362f", ramp: ["#1a1719", "#2e292b", "#484144"] },
			{ color: "#4a3236", ramp: ["#1c1414", "#332626", "#4e3c3a"] },
		],
	},
	asteroid: {
		kind: "rocky",
		relief: 0.15,
		...BARE,
		dials: { ...AIRLESS, pits: [0.3, 0.45], wear: [0.5, 0.8], plains: [0, 0.3] },
		colors: { stain: ["#000000"] },
		looks: [
			{ color: "#7b7168", ramp: ["#35302c", "#58504a", "#7b7168", "#9f9488", "#b8aea1"] },
			{ color: "#6a6866", ramp: ["#2c2b2a", "#4a4846", "#6a6866", "#8c8987", "#a8a5a2"] },
		],
	},
	"geo-cyclic": {
		kind: "living",
		relief: 0.12,
		clouds: 0.7,
		air: { color: "#d8c9a0", depth: 0.7 },
		dials: {
			cover: [0.3, 0.48],
			scale: [1.1, 1.8],
			bare: [0.42, 0.55],
			gather: [0, 0.3],
			dry: [0.5, 0.75],
		},
		colors: { ...FROZEN, water: ["#8fa58a", "#5b8a83", "#37656b", "#1f444f"], stain: ["#000000"] },
		looks: [
			{ color: "#9a7a4a", ramp: ["#6d6c3e", "#948050", "#a8623a", "#b98258", "#a39a80", "#6e4634"] },
			{ color: "#8f8250", ramp: ["#5f6a3c", "#86804a", "#a8804a", "#c0a068", "#9a947c", "#6a503c"] },
		],
	},
	vesperian: {
		kind: "living",
		relief: 0.11,
		clouds: 0.8,
		air: { color: "#a8d0f0", depth: 0.8 },
		dials: {
			cover: [0.36, 0.5],
			scale: [1, 1.5],
			bare: [0.42, 0.55],
			gather: [0, 0.3],
			dry: [0.25, 0.45],
		},
		colors: { ...FROZEN, water: ["#4fa0a8", "#2b7494", "#174d76", "#0c2f54"], stain: ["#000000"] },
		looks: [
			{ color: "#8fb3c4", ramp: ["#4d6b3a", "#77813f", "#b08a4f", "#c8a468", "#8b8871", "#8a7a66"] },
			{ color: "#93a8b4", ramp: ["#5c5a44", "#84704a", "#a87a50", "#c49a6c", "#8a806c", "#7f6a5a"] },
		],
	},
	"jani-lithic": {
		kind: "baked",
		relief: 0.1,
		clouds: 0,
		air: { color: "#c9a98c", depth: 0.2 },
		dials: { ...AIRLESS, pits: [0.12, 0.3], wear: [0.5, 0.8], scale: [3, 5.5], cracks: [0.4, 1] },
		colors: { glow: GLOW },
		looks: [
			{ color: "#c4b59c", stain: ["#6e6257"], night: ["#1d2026", "#3b3f47"], ramp: ["#8f8271", "#b5a58c", "#d3c6ad", "#ece4d2"] },
			{ color: "#9c5a3c", stain: ["#54403a"], night: ["#1e1a1f", "#3f363a"], ramp: ["#5e3023", "#8a4a31", "#b06c48", "#d09a72"] },
			{ color: "#5f5a58", stain: ["#3c3a3e"], night: ["#15171c", "#2f333b"], ramp: ["#2c2a2b", "#474344", "#67615e", "#8c847c"] },
			{ color: "#b08a50", stain: ["#5f5142"], night: ["#1c1d22", "#3c3b40"], ramp: ["#6e5232", "#977343", "#bd9a61", "#dcc492"] },
		],
	},
	"proto-dwarf": {
		kind: "molten",
		relief: 0.08,
		clouds: 0,
		air: { color: "#ff7a30", depth: 0.5 },
		dials: { ...AIRLESS, pits: [0, 0.08], wear: [0.9, 1], scale: [3.4, 4.6], heat: [0.75, 0.95], lakes: [0.9, 1] },
		colors: { glow: GLOW },
		looks: [{ color: "#c4581c", ramp: ["#2a120a", "#4e2210", "#743418"] }],
	},
	"proto-terrestrial": {
		kind: "molten",
		relief: 0.08,
		clouds: 0,
		air: { color: "#ff8a3a", depth: 0.8 },
		dials: { ...AIRLESS, pits: [0, 0], wear: [1, 1], scale: [2.6, 3.6], heat: [0.75, 0.95], lakes: [0.9, 1] },
		colors: { glow: GLOW },
		looks: [{ color: "#cc6420", ramp: ["#2c140a", "#522610", "#7a3a1a"] }],
	},
	"proto-helian": {
		kind: "molten",
		relief: 0.05,
		clouds: 0.35,
		air: { color: "#ffb070", depth: 1.2 },
		dials: { cover: [0.3, 0.45], pits: [0, 0], wear: [1, 1], scale: [1.8, 2.6], heat: [0.8, 1], lakes: [0.9, 1] },
		colors: { glow: GLOW },
		looks: [{ color: "#d98440", ramp: ["#3a1a0c", "#663014", "#944a20"] }],
	},
}
