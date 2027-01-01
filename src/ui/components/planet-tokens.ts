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

const MAGMA_LOOKS = [
	{ color: "#b04a1c", ramp: ["#140c0a", "#2a1812", "#46281c"], glow: GLOW },
	{ color: "#8e2a1a", ramp: ["#100c0e", "#221a1e", "#3a2c30"], glow: ["#3c0a08", "#9c1c0c", "#e0501c", "#ffc070"] },
	{ color: "#b8701e", ramp: ["#16120c", "#302616", "#4e3e24"], glow: ["#4a1c04", "#b45408", "#f0a024", "#fff2b8"] },
	{ color: "#9a3c28", ramp: ["#1a1210", "#3a2a26", "#5e463e"], glow: ["#4a1210", "#b42c18", "#f4743c", "#ffe0b4"] },
]

const SCARRED = {
	kind: "molten",
	relief: 0.13,
	dials: { ...AIRLESS, pits: [0.16, 0.3], wear: [0, 0.3], scale: [2, 3.2], lakes: [0, 0.2] },
	colors: { glow: GLOW },
	looks: [
		{ color: "#37322f", ramp: ["#121011", "#282424", "#4a4442"] },
		{ color: "#3a2f2a", ramp: ["#15100e", "#2c231f", "#52443c"] },
		{ color: "#2f3338", ramp: ["#0f1114", "#23272c", "#454b52"] },
	],
}

const YOUNG_GIANT_LOOKS = [
	{ color: "#a8684c", stain: ["#8a3c28"], ramp: ["#5c3428", "#84503c", "#a8684c", "#c48a68", "#dcb08c"] },
	{ color: "#9a5a5c", stain: ["#7c3038"], ramp: ["#542c32", "#7a4246", "#9a5a5c", "#b87c78", "#d4a49c"] },
	{ color: "#b48a5c", stain: ["#9a5c30"], ramp: ["#6a4a30", "#906a46", "#b48a5c", "#cca87c", "#e2c8a0"] },
	{ color: "#8a6a78", stain: ["#6c3c50"], ramp: ["#4a343e", "#6a4e5a", "#8a6a78", "#a88a94", "#c8aeb4"] },
	{ color: "#a87a68", stain: ["#70403c"], ramp: ["#5e4038", "#846050", "#a87a68", "#c29c88", "#dcc0ac"] },
]

export const YOUNG_TOKENS = {
	scarred: SCARRED,
	giants: YOUNG_GIANT_LOOKS,
	airs: {
		exotic: [
			{ air: "#a87c64", cloud: "#6a5c54" },
			{ air: "#c8a24c", cloud: "#b0965a" },
			{ air: "#b8a89c", cloud: "#a09a96" },
		],
		corrosive: [
			{ air: "#d8dce0", cloud: "#dfe2e4" },
			{ air: "#d0b888", cloud: "#cdbb94" },
		],
		insidious: [
			{ air: "#d4a83c", cloud: "#c4a050" },
			{ air: "#c07038", cloud: "#8a5a40" },
			{ air: "#a4a860", cloud: "#989868" },
		],
		gas: [
			{ air: "#e4b48c", cloud: "#cfa488" },
			{ air: "#c8a0a4", cloud: "#a88890" },
		],
	},
}

export const RING_TOKENS = {
	gold: ["#d8c69a", "#eadcb8", "#bca67a", "#a48c66"],
	sand: ["#cac2b0", "#e4dece", "#a89e8c", "#8e8474"],
	"blue-gray": ["#b8c4cf", "#dce6ee", "#94a2b0", "#76848e"],
	umber: ["#a89f8f", "#c8beac", "#867a6a", "#6a5e50"],
}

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

export const CARBON_TOKENS = {
	rock: [
		{
			color: "#2b2c31",
			air: "#c98a42",
			snow: ["#3c3c42", "#85868c", "#ccd0d6"],
			ramp: ["#121317", "#1e2025", "#2c2e34", "#3e4148", "#5c5f68", "#ccd2dc"],
			stain: ["#08080a"],
			flow: ["#060608"],
			salt: ["#6a6c74", "#d8dce4"],
			cleft: ["#050506"],
			night: ["#0a0a0d", "#1c1d22"],
		},
		{
			color: "#262e38",
			air: "#b8904c",
			snow: ["#36414a", "#7c8c98", "#c8d8e2"],
			ramp: ["#0e141b", "#19222c", "#26313d", "#374453", "#566573", "#b4d6e8"],
			stain: ["#0a0c10"],
			flow: ["#050709"],
			salt: ["#5e7480", "#c8e2ec"],
			cleft: ["#04060a"],
			night: ["#080b10", "#18202a"],
		},
		{
			color: "#33291f",
			air: "#d08838",
			snow: ["#443a30", "#8e8070", "#d2c6b4"],
			ramp: ["#15110d", "#241e18", "#352c23", "#493e32", "#675847", "#dccdb0"],
			stain: ["#140c06"],
			flow: ["#080605"],
			salt: ["#7c6c54", "#e2d6bc"],
			cleft: ["#080504"],
			night: ["#0c0a0a", "#201c1a"],
		},
	],
	ice: [
		{ color: "#8f979f", ramp: ["#2e3238", "#767e88", "#dce4ea"], stain: ["#0a0a0c"] },
		{ color: "#9a9084", ramp: ["#38302a", "#867a6e", "#e6ded2"], stain: ["#120c08"] },
	],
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
		kind: "restless",
		relief: 0.12,
		clouds: 0.75,
		air: { color: "#a9c4d6", depth: 0.6 },
		dials: {},
		colors: { ...FROZEN, water: SEAS.teal },
		looks: [],
		variants: {
			none: {
				dials: { cover: [0.1, 0.35], basin: [0, 0.18], plains: [0.4, 1], vents: [0.12, 0.26], rifts: [0.8, 1], rime: [1, 1] },
				looks: [
					{
						color: "#9a6a48",
						cleft: ["#3c201c"],
						flow: ["#2c2220"],
						stain: ["#b8763c"],
						salt: ["#d0ac80", "#ecd4b0"],
						ramp: ["#5a3a28", "#845438", "#ac7850", "#d0a27a"],
					},
					{
						color: "#a89878",
						cleft: ["#5c3c2c"],
						flow: ["#38322e"],
						stain: ["#8e5436"],
						salt: ["#d4c8a8", "#f0e8d0"],
						ramp: ["#6c5f4a", "#8f8064", "#b2a284", "#d6c8ac"],
					},
					{
						color: "#66605e",
						cleft: ["#2a2022"],
						flow: ["#1e1e22"],
						stain: ["#8a5a3c"],
						salt: ["#a8a098", "#d4ccc4"],
						ramp: ["#383436", "#544e4e", "#767070", "#9c948e"],
					},
					{
						color: "#a47e82",
						cleft: ["#4a2830"],
						flow: ["#302a30"],
						stain: ["#b48450"],
						salt: ["#ceb4b0", "#ecdcd4"],
						ramp: ["#5e4248", "#866266", "#ac868a", "#d0b0ac"],
					},
				],
			},
			water: {
				dials: { cover: [0.3, 0.48], basin: [0, 0.05], plains: [0.2, 0.7], vents: [0.08, 0.2], rifts: [0.7, 1], rime: [0.3, 0.9] },
				looks: [
					{
						color: "#8c8254",
						cleft: ["#4a2e24"],
						flow: ["#2a2624"],
						stain: ["#7a4630"],
						salt: ["#c8b890", "#e4d8b8"],
						ramp: ["#46502e", "#6e6c40", "#9a8654", "#c4aa7c"],
					},
					{
						color: "#9a6a48",
						cleft: ["#3c201c"],
						flow: ["#2c2220"],
						stain: ["#b8763c"],
						salt: ["#d0ac80", "#ecd4b0"],
						ramp: ["#5a3a28", "#845438", "#ac7850", "#d0a27a"],
					},
					{
						color: "#6a7c70",
						cleft: ["#2e2a28"],
						flow: ["#22282a"],
						stain: ["#8a7048"],
						salt: ["#aab8a4", "#d4dccc"],
						ramp: ["#34483c", "#54695a", "#7c8c7a", "#aab29c"],
					},
					{
						color: "#a89878",
						cleft: ["#5c3c2c"],
						flow: ["#38322e"],
						stain: ["#8e5436"],
						salt: ["#d4c8a8", "#f0e8d0"],
						ramp: ["#6c5f4a", "#8f8064", "#b2a284", "#d6c8ac"],
					},
				],
			},
			ammonia: {
				dials: { cover: [0.25, 0.42], basin: [0, 0.12], plains: [0.1, 0.5], vents: [0.05, 0.14], rifts: [0.8, 1], rime: [0.1, 0.5] },
				looks: [
					{
						color: "#a49c94",
						air: "#cfcabc",
						cleft: ["#5c4a44"],
						flow: ["#3a383e"],
						stain: ["#9c8a6c"],
						salt: ["#c8c0b8", "#e8e2dc"],
						ramp: ["#6a6462", "#8c8480", "#aea69e", "#d2cac0"],
					},
					{
						color: "#8c94a8",
						air: "#c2c8d8",
						cleft: ["#3e3c50"],
						flow: ["#2c3040"],
						stain: ["#94848c"],
						salt: ["#b8bccc", "#dce0ea"],
						ramp: ["#4e566a", "#6e778c", "#929aac", "#bcc2ce"],
					},
					{
						color: "#b0a07c",
						air: "#dcd0ac",
						cleft: ["#64462e"],
						flow: ["#3e3830"],
						stain: ["#a0743c"],
						salt: ["#d0c49c", "#ece4c4"],
						ramp: ["#6e6048", "#948262", "#b8a684", "#d8cab0"],
					},
				],
			},
			methane: {
				dials: { cover: [0.2, 0.4], basin: [0, 0.06], plains: [0, 0.3], vents: [0.02, 0.07], rifts: [1, 1], rime: [0.5, 1.1] },
				looks: [
					{
						color: "#d8d4c8",
						air: "#d8b88c",
						cleft: ["#8a5238"],
						flow: ["#6e5a4c"],
						stain: ["#a87c58"],
						salt: ["#c8b8a0", "#e8dccc"],
						ramp: ["#a8a49c", "#c8c4b8", "#e0dcd0", "#f4f0e8"],
					},
					{
						color: "#b8ccd6",
						air: "#c4ccd0",
						cleft: ["#4c6074"],
						flow: ["#52606c"],
						stain: ["#8c8c88"],
						salt: ["#b0c0c8", "#dce8ec"],
						ramp: ["#8ca4b4", "#aec4d0", "#ccdde4", "#ecf4f6"],
					},
					{
						color: "#cca488",
						air: "#dc9a5e",
						cleft: ["#6a3424"],
						flow: ["#584038"],
						stain: ["#96583c"],
						salt: ["#c8a080", "#e4c8ac"],
						ramp: ["#946c58", "#b88c70", "#d4ae90", "#ecd0b8"],
					},
				],
			},
		},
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
				above: 1700,
				looks: [
					{ color: "#ffbc2c", stain: ["#f08010"], ramp: ["#d86808", "#f79410", "#ffbc2c", "#ffd964", "#fff0b0"] },
					{ color: "#fccb50", stain: ["#f0a030"], ramp: ["#d47c18", "#f2a428", "#fccb50", "#ffe690", "#fff6cc"] },
					{ color: "#f88a14", stain: ["#d84c06"], ramp: ["#b84404", "#e46608", "#f88a14", "#ffae30", "#ffd070"] },
				],
			},
			{
				above: 1270,
				looks: [
					{ color: "#dc5618", stain: ["#a82c0c"], ramp: ["#86240a", "#b83a0e", "#dc5618", "#f47c34", "#ffa860"] },
					{ color: "#cc4226", stain: ["#8c1e14"], ramp: ["#741a12", "#a42c1a", "#cc4226", "#ea6440", "#ff9468"] },
					{ color: "#e06a14", stain: ["#b8380a"], ramp: ["#8a3008", "#bc4a0c", "#e06a14", "#f48c28", "#ffb458"] },
					{ color: "#b03226", stain: ["#701418"], ramp: ["#5a1414", "#86201c", "#b03226", "#d44c38", "#f0785c"] },
				],
			},
			{
				above: 970,
				looks: [
					{ color: "#8a2018", stain: ["#a02c14"], ramp: ["#3a0c0c", "#621410", "#8a2018", "#b03024", "#d85038"] },
					{ color: "#74202e", stain: ["#5c1630"], ramp: ["#300e18", "#501622", "#74202e", "#9a2c40", "#c04a5c"] },
					{ color: "#622c46", stain: ["#8c3a34"], ramp: ["#281220", "#441e34", "#622c46", "#82405c", "#a85a78"] },
					{ color: "#2a1714", stain: ["#5a2010"], ramp: ["#0e0808", "#1a0e0d", "#2a1714", "#42261f", "#6a4034"] },
					{ color: "#944034", stain: ["#a84834"], ramp: ["#441a18", "#6c2a24", "#944034", "#bc5c48", "#e0886c"] },
				],
			},
			{
				above: 750,
				looks: [
					{ color: "#706c60", stain: ["#7a6450"], ramp: ["#363430", "#524e46", "#706c60", "#908c7e", "#b4b0a0"] },
					{ color: "#5c4c78", stain: ["#84506c"], ramp: ["#28203c", "#40345a", "#5c4c78", "#7c6a98", "#a08cb8"] },
					{ color: "#6c4e44", stain: ["#7a3e34"], ramp: ["#30221f", "#4c3630", "#6c4e44", "#8c6a5a", "#b08c78"] },
					{ color: "#5e6e7e", stain: ["#8a6a58"], ramp: ["#2a3442", "#435060", "#5e6e7e", "#7c8e9c", "#a0b0bc"] },
					{ color: "#4c3e52", stain: ["#3a2c5c"], ramp: ["#201a26", "#342a3a", "#4c3e52", "#68586e", "#8a7a94"] },
					{ color: "#866252", stain: ["#9a4c3c"], ramp: ["#402e2a", "#62463c", "#866252", "#a88470", "#c8a890"] },
				],
			},
			{
				above: 500,
				looks: [
					{ color: "#1c3cc0", stain: ["#1a1a8c"], ramp: ["#0a186c", "#12289a", "#1c3cc0", "#345cdc", "#5c84f0"] },
					{ color: "#1452a8", stain: ["#0e7c9c"], ramp: ["#08265c", "#0c3a84", "#1452a8", "#2470c8", "#4c9ce4"] },
					{ color: "#3024b8", stain: ["#3a14a0"], ramp: ["#160e64", "#221890", "#3024b8", "#443edc", "#6c70f0"] },
					{ color: "#105c80", stain: ["#0c5a9c"], ramp: ["#062c46", "#0a4262", "#105c80", "#1c7ca0", "#3ca4c4"] },
					{ color: "#566860", stain: ["#6c7050"], ramp: ["#2a3432", "#3e4c48", "#566860", "#74867c", "#98a89c"] },
					{ color: "#1868c4", stain: ["#1038a4"], ramp: ["#0a346e", "#104c9c", "#1868c4", "#2c8ce0", "#58b4f4"] },
				],
			},
			{
				above: 348,
				looks: [
					{ color: "#3c8cdc", stain: ["#1c58c0"], ramp: ["#164a90", "#2468bc", "#3c8cdc", "#64b0ec", "#9cd4f8"] },
					{ color: "#2c98b0", stain: ["#1878a0"], ramp: ["#12566c", "#1c7690", "#2c98b0", "#50bccc", "#8ce0e4"] },
					{ color: "#28906c", stain: ["#1c8468"], ramp: ["#10503c", "#187052", "#28906c", "#48b48c", "#80d8b0"] },
					{ color: "#2c60cc", stain: ["#1c3cb0"], ramp: ["#123078", "#1c46a4", "#2c60cc", "#4c84e4", "#84b4f4"] },
					{ color: "#68a0c0", stain: ["#3c80a8"], ramp: ["#2e5c80", "#467ea4", "#68a0c0", "#94c4d8", "#c4e4ec"] },
				],
			},
			{
				above: 248,
				looks: [
					{ color: "#8cbce8", stain: ["#5484cc"], ramp: ["#4474ac", "#6498d0", "#8cbce8", "#bcdcf4", "#eaf6fc"] },
					{ color: "#70c4c4", stain: ["#3c9cac"], ramp: ["#307a84", "#489ea4", "#70c4c4", "#a8e0dc", "#e0f8f4"] },
					{ color: "#c8ccda", stain: ["#98a0c4"], ramp: ["#8088a4", "#a6acc2", "#c8ccda", "#e4e6ec", "#fbfbf8"] },
					{ color: "#50b4e0", stain: ["#2c7cc0"], ramp: ["#206898", "#308cc0", "#50b4e0", "#8cd8f0", "#d4f4fc"] },
					{ color: "#a0c0b4", stain: ["#88a890"], ramp: ["#587c7c", "#7a9e98", "#a0c0b4", "#c8dcd0", "#ecf4e8"] },
					{ color: "#d4bcbc", stain: ["#c0988c"], ramp: ["#8a7884", "#b09aa0", "#d4bcbc", "#ecdcd8", "#fbf4f0"] },
				],
			},
			{
				above: 173,
				looks: [
					{ color: "#b0c8c8", stain: ["#a0b8a4"], ramp: ["#6a868e", "#8ca8ac", "#b0c8c8", "#d4e4e0", "#f2f8f6"] },
					{ color: "#b0bcdc", stain: ["#a8a0c8"], ramp: ["#68789c", "#8c9ac0", "#b0bcdc", "#d4dcf0", "#f4f6fc"] },
					{ color: "#d8caa4", stain: ["#a8b098"], ramp: ["#92845f", "#b8a880", "#d8caa4", "#ece2c8", "#fbf7ea"] },
					{ color: "#7cb4d4", stain: ["#70a8b8"], ramp: ["#3c6e90", "#5890b4", "#7cb4d4", "#acd4ea", "#dcf0f8"] },
					{ color: "#d0b0a0", stain: ["#b87c64"], ramp: ["#8a6a5e", "#b08c7c", "#d0b0a0", "#e8d4c8", "#f8f0ea"] },
					{ color: "#b4bc88", stain: ["#8c9c6c"], ramp: ["#6c744c", "#909868", "#b4bc88", "#d4dcb0", "#f0f4dc"] },
				],
			},
			{
				above: 80,
				looks: [
					{ color: "#cfa882", stain: ["#a8552e"], ramp: ["#6e4a34", "#a8764e", "#cfa882", "#e6d2b4", "#f4ead8"] },
					{ color: "#d8c090", stain: ["#b08a50"], ramp: ["#94784c", "#bc9c68", "#d8c090", "#ead9b2", "#f6edd4"] },
					{ color: "#c48a5a", stain: ["#8a3420"], ramp: ["#5c2e1e", "#945434", "#c48a5a", "#e0b98a", "#f6e2c0"] },
					{ color: "#dcaca8", stain: ["#b86c5c"], ramp: ["#946460", "#bc8884", "#dcaca8", "#ecd0cc", "#f4ecf0"] },
					{ color: "#a89e94", stain: ["#8a5a3c"], ramp: ["#4f4842", "#7d736a", "#a89e94", "#cdc5ba", "#eee9e0"] },
					{ color: "#c06c58", stain: ["#a04434"], ramp: ["#6c342e", "#984c40", "#c06c58", "#dc9078", "#f0b8a4"] },
					{ color: "#b8b070", stain: ["#8c9454"], ramp: ["#6c6638", "#948c50", "#b8b070", "#d4d098", "#ecebc8"] },
					{ color: "#5894c0", stain: ["#3c78b0"], ramp: ["#245078", "#3870a0", "#5894c0", "#8cbcdc", "#c8e4f4"] },
				],
			},
			{
				above: 0,
				looks: [
					{ color: "#a4d0d4", stain: ["#7cb4c0"], ramp: ["#6ca4b0", "#88bcc4", "#a4d0d4", "#c0e0e0", "#dcf0ee"] },
					{ color: "#7eacd0", stain: ["#4c7cb8"], ramp: ["#4474ac", "#5e90c0", "#7eacd0", "#a4c8e0", "#d0e4f0"] },
					{ color: "#3878c0", stain: ["#2850b0"], ramp: ["#183e7c", "#2458a0", "#3878c0", "#5c9cd8", "#90c4ec"] },
					{ color: "#ccb08c", stain: ["#b07c58"], ramp: ["#7c624c", "#a8886a", "#ccb08c", "#e4d0b4", "#f4ead8"] },
					{ color: "#cc9890", stain: ["#b47468"], ramp: ["#7c5854", "#a87870", "#cc9890", "#e4bcb4", "#f4dcd8"] },
					{ color: "#3c98b0", stain: ["#2c80a0"], ramp: ["#1c566c", "#28768e", "#3c98b0", "#64bccc", "#9cdce0"] },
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
		kind: "restless",
		relief: 0.11,
		clouds: 0.75,
		air: { color: "#d8c9a0", depth: 0.7 },
		dials: {},
		colors: { ...FROZEN, water: SEAS.water, cleft: ["#000000"] },
		looks: [],
		variants: {
			quiet: {
				air: { color: "#c8bca6", depth: 0.3 },
				dials: { cover: [0, 0.14], basin: [0.12, 0.42], plains: [0.2, 1], vents: [0.02, 0.1], rifts: [0, 0], rime: [0.45, 0.8] },
				looks: [
					{ color: "#b08a58", flow: ["#4a3a30"], stain: ["#8a4a30"], salt: ["#cdb592", "#f0e6d2"], ramp: ["#6f5236", "#96714a", "#ba9262", "#dcbc8c"] },
					{ color: "#77736e", flow: ["#2c2c30"], stain: ["#8f8068"], salt: ["#aaa69c", "#e6e4dc"], ramp: ["#45434a", "#64615f", "#88837c", "#aea79c"] },
					{ color: "#a05a3e", flow: ["#3a2524"], stain: ["#c98a4e"], salt: ["#c9987a", "#ecd6c0"], ramp: ["#5e3026", "#8a4a34", "#b26a48", "#d2966e"] },
					{ color: "#bdb29c", flow: ["#57504a"], stain: ["#a8764a"], salt: ["#d9cdb0", "#f6f0e0"], ramp: ["#857a68", "#a89c86", "#c6bba4", "#e0d8c6"] },
					{ color: "#8a7650", flow: ["#332e28"], stain: ["#9a5430"], salt: ["#c4b060", "#eee0a0"], ramp: ["#4e4230", "#705f42", "#94805a", "#baa880"] },
					{ color: "#707a86", flow: ["#282c36"], stain: ["#8a6a60"], salt: ["#c0a8a6", "#ecdcd8"], ramp: ["#3e4652", "#5c6672", "#808a94", "#aab2b8"] },
				],
			},
			active: {
				dials: { cover: [0.28, 0.5], basin: [0, 0.1], plains: [0.3, 0.9], vents: [0.1, 0.28], rifts: [0, 0], rime: [0.1, 0.4] },
				looks: [
					{
						color: "#a8783e",
						air: "#e0b070",
						flow: ["#30241e"],
						stain: ["#b0502a"],
						salt: ["#b89460", "#dcc08c"],
						ramp: ["#5a3e26", "#845c36", "#aa8050", "#cca878"],
					},
					{
						color: "#9a6460",
						air: "#d8a09a",
						flow: ["#2c2024"],
						stain: ["#c88a50"],
						salt: ["#b48a84", "#dcbab0"],
						ramp: ["#503236", "#784c4c", "#a07068", "#c69c90"],
					},
					{
						color: "#6f8a70",
						air: "#a8c8ac",
						flow: ["#24302c"],
						stain: ["#a89248"],
						salt: ["#9cac8c", "#ccd4b8"],
						ramp: ["#36483e", "#546a56", "#7c9078", "#a8b69c"],
					},
					{
						color: "#827890",
						air: "#b8aed0",
						flow: ["#26242e"],
						stain: ["#a87a6a"],
						salt: ["#a49cac", "#d0c8d4"],
						ramp: ["#423c4e", "#625a70", "#887e94", "#b0a8b8"],
					},
					{
						color: "#b09a48",
						air: "#e6d68a",
						flow: ["#332e20"],
						stain: ["#b0602c"],
						salt: ["#c0ac60", "#e8d898"],
						ramp: ["#5a5034", "#80724a", "#a69868", "#cac094"],
					},
					{
						color: "#7a8894",
						air: "#aec6dc",
						flow: ["#22282e"],
						stain: ["#8c6c50"],
						salt: ["#98a4ac", "#ccd4d8"],
						ramp: ["#3c4650", "#5a6670", "#808c94", "#aab4ba"],
					},
				],
			},
		},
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
		air: { color: "#ff8a3a", depth: 0.6 },
		dials: { ...AIRLESS, pits: [0, 0.06], wear: [0.9, 1], scale: [3.4, 4.6], lakes: [0.5, 1] },
		colors: { glow: GLOW },
		looks: MAGMA_LOOKS,
	},
	"proto-terrestrial": {
		kind: "molten",
		relief: 0.08,
		clouds: 0,
		air: { color: "#ff8a3a", depth: 0.8 },
		dials: { ...AIRLESS, pits: [0, 0.06], wear: [0.9, 1], scale: [2.6, 3.6], lakes: [0.5, 1] },
		colors: { glow: GLOW },
		looks: MAGMA_LOOKS,
	},
	"proto-helian": {
		kind: "molten",
		relief: 0.08,
		clouds: 0,
		air: { color: "#ff8a3a", depth: 1 },
		dials: { ...AIRLESS, pits: [0, 0.06], wear: [0.9, 1], scale: [1.8, 2.6], lakes: [0.5, 1] },
		colors: { glow: GLOW },
		looks: MAGMA_LOOKS,
	},
}
