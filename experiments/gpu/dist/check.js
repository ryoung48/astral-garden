var SIDES = 6;
function roll$11({ rng: e, count: d, sides: f }) {
	let p = 0;
	for (let m = 0; m < d; m++) p += e.randint({
		min: 1,
		max: f
	});
	return p;
}
function one(f) {
	return roll$11({
		rng: f,
		count: 1,
		sides: SIDES
	});
}
function two(f) {
	return roll$11({
		rng: f,
		count: 2,
		sides: SIDES
	});
}
function odds$1(d) {
	let f = 0;
	for (let p = 1; p <= SIDES; p++) f += Math.max(0, Math.min(SIDES, SIDES + 1 - (d - p)));
	return f / (SIDES * SIDES);
}
const DICE = {
	roll: roll$11,
	one,
	two,
	odds: odds$1
};
var AXIS = Float64Array.of(0, .4, .7, 1, 1.6, 2.8, 5.2, 10, 20, 40, 77, 154, 308, 615, 1230, 2500, 4900, 9800, 19500, 39500, 78700), AU_KM = 1496e5, DAYS_PER_YEAR$1 = 365.25, MAX_NUMBER = AXIS.length - 1, EARTHS_PER_SUN = 332949, MIN_HILL_SPACING = 7.5, KELVIN_AT_ONE_AU = 279, KELVIN_IN_DEEP_SPACE = 2.7, ZONES = [
	"epistellar",
	"inner",
	"outer"
], EPISTELLAR$1 = 0, INNER$3 = 1, OUTER$1 = 2, EPISTELLAR_KELVIN = 344.15, OUTER_KELVIN = 232.15;
function axisOf$1(e) {
	if (e <= 0) return 0;
	if (e >= MAX_NUMBER) return AXIS[MAX_NUMBER];
	let d = Math.floor(e);
	return AXIS[d] + (AXIS[d + 1] - AXIS[d]) * (e - d);
}
function numberOf(e) {
	if (e <= 0) return 0;
	if (e >= AXIS[MAX_NUMBER]) return MAX_NUMBER;
	let d = 0;
	for (; e > AXIS[d + 1];) d++;
	return d + (e - AXIS[d]) / (AXIS[d + 1] - AXIS[d]);
}
function years$1({ axis: e, mass: d }) {
	return Math.sqrt(e * e * e / d);
}
function moonDays({ distance: e, mass: d }) {
	return years$1({
		axis: e / AU_KM,
		mass: d / EARTHS_PER_SUN
	}) * DAYS_PER_YEAR$1;
}
function hillRadius({ axis: e, mass: d, hostMass: f }) {
	return e * AU_KM * Math.cbrt(d / (3 * f * EARTHS_PER_SUN));
}
function kelvin({ luminosity: e, axis: d }) {
	return e === 0 ? KELVIN_IN_DEEP_SPACE : KELVIN_AT_ONE_AU * Math.sqrt(Math.sqrt(e) / d);
}
function zone(e) {
	let d = kelvin(e);
	return d > EPISTELLAR_KELVIN ? EPISTELLAR$1 : d > OUTER_KELVIN ? INNER$3 : OUTER$1;
}
function heatedAxis({ luminosity: e, kelvin: d }) {
	return Math.sqrt(e) * (KELVIN_AT_ONE_AU / d) ** 2;
}
function habitableAxis(e) {
	return Math.sqrt(e);
}
function nextClearAxis({ axis: e, innerMass: d, outerMass: f, hostMass: p }) {
	let m = MIN_HILL_SPACING / 2 * Math.cbrt((d + f) / (3 * p * EARTHS_PER_SUN));
	return m >= 1 ? Infinity : e * (1 + m) / (1 - m);
}
function eccentricity({ rng: e, modifier: d }) {
	let f = DICE.two(e) + d;
	return f <= 5 ? 0 : f <= 7 ? e.uniform({
		min: .01,
		max: .03
	}) : f <= 9 ? e.uniform({
		min: .04,
		max: .09
	}) : f <= 10 ? e.uniform({
		min: .1,
		max: .35
	}) : f <= 11 ? e.uniform({
		min: .15,
		max: .65
	}) : e.uniform({
		min: .4,
		max: .9
	});
}
function inclination(e) {
	let d = DICE.two(e);
	return d <= 6 ? DICE.one(e) / 2 : d === 7 ? DICE.one(e) : d === 8 ? DICE.two(e) : d === 9 ? DICE.two(e) * 3 + DICE.one(e) : d === 10 ? (DICE.one(e) + 1) * 5 + DICE.one(e) : d === 11 ? DICE.roll({
		rng: e,
		count: 3,
		sides: 6
	}) * 5 - DICE.one(e) : 180 - inclination(e);
}
function tilt(e) {
	let d = DICE.two(e);
	if (d <= 4) return e.uniform({
		min: .01,
		max: .1
	});
	if (d <= 5) return e.uniform({
		min: .2,
		max: 1.2
	});
	if (d <= 6) return e.uniform({
		min: 1,
		max: 6
	});
	if (d <= 7) return e.uniform({
		min: 7,
		max: 12
	});
	if (d <= 9) return e.uniform({
		min: 10,
		max: 35
	});
	let f = DICE.one(e);
	return f <= 2 ? e.uniform({
		min: 20,
		max: 70
	}) : f <= 4 ? e.uniform({
		min: 40,
		max: 90
	}) : f <= 5 ? e.uniform({
		min: 91,
		max: 126
	}) : e.uniform({
		min: 144,
		max: 180
	});
}
const ORBIT = {
	AU_KM,
	EARTHS_PER_SUN,
	MAX_NUMBER,
	EPISTELLAR: EPISTELLAR$1,
	INNER: INNER$3,
	OUTER: OUTER$1,
	ZONES,
	axisOf: axisOf$1,
	numberOf,
	years: years$1,
	moonDays,
	hillRadius,
	kelvin,
	zone,
	heatedAxis,
	habitableAxis,
	nextClearAxis,
	eccentricity,
	inclination,
	tilt
}, CATALOG = { TYPES: [
	"asteroid belt",
	"rockball",
	"snowball",
	"meltball",
	"hebean",
	"geo-tidal",
	"stygian",
	"arid",
	"oceanic",
	"tectonic",
	"telluric",
	"acheronian",
	"helian",
	"panthalassic",
	"asphodelian",
	"jovian",
	"chthonian",
	"asteroid",
	"geo-cyclic",
	"vesperian",
	"jani-lithic",
	"proto-dwarf",
	"proto-terrestrial",
	"proto-helian"
] };
function at({ values: e, position: d }) {
	let f = Math.max(0, Math.min(e.length - 2, Math.floor(d)));
	return e[f] + (e[f + 1] - e[f]) * (d - f);
}
const SERIES = { at };
var IDS = [
	"O",
	"B",
	"A",
	"F",
	"G",
	"K",
	"M",
	"L",
	"T",
	"Y",
	"D",
	"NS",
	"BH"
], O = 0, B = 1, A = 2, F = 3, G = 4, K = 5, M = 6, L = 7, T = 8, Y = 9, WHITE_DWARF = 10, NEUTRON_STAR = 11, BLACK_HOLE = 12, LUMINOSITY_IDS = [
	"Ia",
	"Ib",
	"II",
	"III",
	"IV",
	"V",
	"VI",
	"ordinary",
	"pulsar",
	"magnetar"
], IA = 0, IB = 1, II = 2, III = 3, IV = 4, V = 5, VI = 6, ORDINARY$1 = 7, PULSAR = 8, MAGNETAR = 9, MASS = [
	Float64Array.of(200, 80, 60, 30, 20, 15, 13, 12, 12, 13, 14, 18, 20, 25, 30),
	Float64Array.of(150, 60, 40, 25, 15, 13, 12, 10, 10, 11, 12, 13, 15, 20, 25),
	Float64Array.of(130, 40, 30, 20, 14, 11, 10, 8, 8, 10, 10, 12, 14, 16, 18),
	Float64Array.of(110, 30, 20, 10, 8, 6, 4, 3, 2.5, 2.4, 1.1, 1.5, 1.8, 2.4, 8),
	Float64Array.of(20, 20, 20, 10, 4, 2.3, 2, 1.5, 1.7, 1.2, 1.5, 1.5, 1.5, 1.5, 1.5),
	Float64Array.of(90, 60, 18, 5, 2.2, 1.8, 1.5, 1.3, 1.08, .9, .8, .7, .5, .16, .08, .06, .05, .04, .025, .013),
	Float64Array.of(2, 1.5, .5, .4, .4, .5, .6, .7, .8, .7, .6, .5, .4, .12, .075)
], DIAMETER = [
	Float64Array.of(25, 22, 20, 60, 120, 180, 210, 280, 330, 360, 420, 600, 900, 1200, 1800),
	Float64Array.of(24, 20, 14, 25, 50, 75, 85, 115, 135, 150, 180, 260, 380, 600, 800),
	Float64Array.of(22, 18, 12, 14, 30, 45, 50, 66, 77, 90, 110, 160, 230, 350, 500),
	Float64Array.of(21, 15, 10, 6, 5, 5, 5, 5, 10, 15, 20, 40, 60, 100, 200),
	Float64Array.of(8, 8, 8, 5, 4, 3, 3, 2, 3, 4, 6, 6, 6, 6, 6),
	Float64Array.of(20, 12, 7, 3.5, 2.2, 2, 1.7, 1.5, 1.04, .95, .9, .8, .7, .2, .1, .08, .09, .11, .1, .1),
	Float64Array.of(.18, .18, .2, .5, .5, .6, .6, .8, .8, .7, .6, .5, .4, .1, .08)
], CLEARED = [
	Float64Array.of(.63, .55, .5, 1.67, 3.34, 4.17, 4.42, 5, 5.21, 5.34, 5.59, 6.17, 6.8, 7.2, 7.8),
	Float64Array.of(.6, .5, .35, .63, 1.4, 2.17, 2.5, 3.25, 3.59, 3.84, 4.17, 4.84, 5.42, 6.17, 6.59),
	Float64Array.of(.55, .45, .3, .35, .75, 1.17, 1.33, 1.87, 2.24, 2.67, 3.17, 4, 4.59, 5.3, 5.92),
	Float64Array.of(.53, .38, .25, .15, .13, .13, .13, .13, .25, .38, .5, 1, 1.68, 3, 4.34),
	Float64Array.of(.2, .2, .2, .13, .1, .07, .07, .06, .07, .1, .15, .15, .15, .15, .15),
	Float64Array.of(.5, .3, .18, .09, .06, .05, .04, .03, .03, .02, .02, .02, .02, .01, .01),
	Float64Array.of(.01, .01, .01, .01, .015, .015, .015, .015, .02, .02, .02, .01, .01, .01, .01)
], TEMPERATURE = Float64Array.of(5e4, 4e4, 3e4, 15e3, 1e4, 8e3, 7500, 6500, 5920, 5600, 5200, 4400, 3700, 3e3, 2400, 1850, 1300, 900, 550, 300), SUNLIKE_ODDS = Float64Array.of(2, 4, 3), BROWN_DWARF_CLEARED = .005, REMNANT_CLEARED = .001;
function isMainSequence(e) {
	return e <= M;
}
function isBrownDwarf(e) {
	return e >= L && e <= Y;
}
function isRemnant(e) {
	return e >= WHITE_DWARF;
}
function isGiant(e) {
	return e <= III;
}
function _position({ spectral: e, subtype: d }) {
	return 2 * e + 2 * d / 9;
}
function mass$1(e) {
	return SERIES.at({
		values: MASS[e.luminosityClass],
		position: _position(e)
	});
}
function diameter$1(e) {
	return SERIES.at({
		values: DIAMETER[e.luminosityClass],
		position: _position(e)
	});
}
function temperature$1(e) {
	return SERIES.at({
		values: TEMPERATURE,
		position: _position(e)
	});
}
function cleared(e) {
	return isRemnant(e.spectral) ? REMNANT_CLEARED : isBrownDwarf(e.spectral) ? BROWN_DWARF_CLEARED : SERIES.at({
		values: CLEARED[e.luminosityClass],
		position: _position(e)
	});
}
function _rollEvolved(e) {
	let d = DICE.two(e);
	if (d <= 5) return VI;
	if (d <= 8) return IV;
	if (d <= 10) return III;
	let f = DICE.two(e);
	return f <= 8 ? III : f <= 10 ? II : f === 11 ? IB : IA;
}
function _rollHot({ rng: e, luminosityClass: d }) {
	let f = DICE.two(e);
	return f <= 9 && d !== VI ? A : f <= 11 || d === IV ? B : O;
}
function _subtype({ rng: e, spectral: d }) {
	let f = e.randint({
		min: 0,
		max: 9
	});
	return d === K && f > 4 ? f - 5 : f;
}
function roll$10(e) {
	let d = DICE.two(e), f = V;
	d <= 3 && (d = DICE.two(e) + 2, f = _rollEvolved(e)), d <= 6 && (f === IV || f === III) && (d += 5);
	let p = G;
	return d <= 6 ? p = M : d <= 8 ? p = K : d === 11 ? p = f === VI ? G : F : d === 12 && (p = _rollHot({
		rng: e,
		luminosityClass: f
	})), {
		spectral: p,
		luminosityClass: f,
		subtype: _subtype({
			rng: e,
			spectral: p
		})
	};
}
function rollSunlike(e) {
	let d = F + e.weighted(SUNLIKE_ODDS);
	return {
		spectral: d,
		luminosityClass: V,
		subtype: _subtype({
			rng: e,
			spectral: d
		})
	};
}
function rollBrownDwarf(e) {
	return {
		spectral: e.randint({
			min: L,
			max: Y
		}),
		luminosityClass: V,
		subtype: e.randint({
			min: 0,
			max: 9
		})
	};
}
const SPECTRUM = {
	IDS,
	F,
	K,
	M,
	L,
	T,
	Y,
	WHITE_DWARF,
	NEUTRON_STAR,
	BLACK_HOLE,
	LUMINOSITY_IDS,
	II,
	III,
	IV,
	V,
	VI,
	ORDINARY: ORDINARY$1,
	PULSAR,
	MAGNETAR,
	isMainSequence,
	isBrownDwarf,
	isRemnant,
	isGiant,
	mass: mass$1,
	diameter: diameter$1,
	temperature: temperature$1,
	cleared,
	roll: roll$10,
	rollSunlike,
	rollBrownDwarf
};
function hash(e) {
	let d = 2166136261;
	for (let f = 0; f < e.length; f++) d = Math.imul(d ^ e.charCodeAt(f), 16777619);
	return d >>> 0;
}
function seedToNumber(e) {
	let d = e.includes(":") ? "" : e.trim().toLowerCase();
	if (/^[0-9a-z]+$/.test(d)) {
		let e = Number.parseInt(d, 36);
		if (Number.isFinite(e) && e !== 0) return e;
	}
	return Math.abs(hash(e) | 0) || 1;
}
function create$6(e) {
	let d = Math.abs(Math.floor(e * 9301 + 49297)) % 2147483646 + 1, f = () => {
		let e = d * 16807;
		return d = e - Math.floor(e / 2147483647) * 2147483647, (d - 1) / 2147483646;
	}, p = ({ min: e, max: d }) => f() * (d - e) + e, m = ({ min: e, max: d }) => e + Math.floor(f() * (d - e + 1));
	return {
		random: f,
		uniform: p,
		randint: m,
		weighted: (e) => {
			let d = f() * e.reduce((e, d) => e + d, 0);
			for (let f = 0; f < e.length; f++) if (d -= e[f], d <= 0) return f;
			return e.length - 1;
		},
		choice: (e) => e[m({
			min: 0,
			max: Math.max(0, e.length - 1)
		})],
		shuffle: (e) => {
			let d = e.slice();
			for (let e = d.length - 1; e > 0; e--) {
				let f = m({
					min: 0,
					max: e
				}), p = d[e];
				d[e] = d[f], d[f] = p;
			}
			return d;
		}
	};
}
const RANDOM = {
	hash,
	seedToNumber,
	create: create$6
};
var KINDS = [
	"asteroid belt",
	"dwarf",
	"terrestrial",
	"helian",
	"jovian"
], BELT$3 = 0, DWARF = 1, TERRESTRIAL = 2, HELIAN = 3, JOVIAN = 4, type$1 = (e) => CATALOG.TYPES.indexOf(e), ANY_TYPE = -1, MELTBALL = type$1("meltball"), FREEZING$1 = Uint8Array.of(type$1("arid"), type$1("oceanic"), type$1("tectonic")), CHTHONIAN = type$1("chthonian"), mix$1 = (...e) => ({
	types: Uint8Array.from(e, ([e]) => type$1(e)),
	weights: Float64Array.from(e, ([, e]) => e)
}), MIXES = [
	[
		mix$1(["asteroid belt", 1]),
		mix$1(["asteroid belt", 1]),
		mix$1(["asteroid belt", 1])
	],
	[
		mix$1(["rockball", 15], ["hebean", 2], ["geo-tidal", 1]),
		mix$1(["rockball", 1]),
		mix$1(["snowball", 5], ["rockball", 1])
	],
	[
		mix$1(["arid", 5], ["telluric", 1]),
		mix$1(["telluric", 9], ["arid", 9], ["oceanic", 11], ["tectonic", 7]),
		mix$1(["arid", 2], ["tectonic", 1])
	],
	[
		mix$1(["helian", 5], ["asphodelian", 1]),
		mix$1(["helian", 2], ["panthalassic", 1]),
		mix$1(["helian", 1])
	],
	[
		mix$1(["jovian", 5], ["chthonian", 1]),
		mix$1(["jovian", 1]),
		mix$1(["jovian", 1])
	]
], SCORCHED = Uint8Array.of(BELT$3, type$1("stygian"), type$1("acheronian"), type$1("asphodelian"), CHTHONIAN), ROCKY_ODDS = [
	Float64Array.of(2, 2, 1),
	Float64Array.of(2, 3, 1),
	Float64Array.of(2, 2, 1)
], SMALLEST$1 = Int8Array.of(-1, 0, 5, 11, 16), LARGEST$1 = Int8Array.of(-1, 4, 10, 15, 18), JOVIAN_ODDS$1 = Float64Array.of(3, 2, 1), EARTH_KM = 12742, MIN_KM = Float64Array.of(400, 1e3, 2800, 4e3, 5600, 7200, 8800, 10400, 12e3, 13600, 15200, 16800, 18400, 2e4, 21600, 23200, 2 * EARTH_KM, 6 * EARTH_KM, 8 * EARTH_KM), MAX_KM = Float64Array.of(800, 2e3, 3600, 5600, 7200, 8800, 10400, 12e3, 13600, 15200, 16800, 18400, 2e4, 21600, 23200, 24800, 6 * EARTH_KM, 12 * EARTH_KM, 18 * EARTH_KM), NO_SIZE = -1, SMALL_JOVIAN = 16, LARGE_JOVIAN = 18, LARGEST_SEED_KM = MAX_KM[1], SMALL_JOVIAN_SKEW = 2.4, MATERIALS = [
	"exotic ice",
	"mostly ice",
	"mostly rock",
	"rock and metal",
	"mostly metal",
	"compressed metal",
	"hydrogen and helium",
	"carbon"
], MOSTLY_ICE = 1, MOSTLY_ROCK = 2, ROCK_AND_METAL = 3, EMPTY_BELT = {
	type: BELT$3,
	diameter: 0,
	mass: 0,
	material: MOSTLY_ROCK
}, MOSTLY_METAL = 4, ENVELOPE = 6, CARBON = 7, CARBON_CHANCE = .01, MATERIAL_MAX_ROLL = Float64Array.of(-4, 2, 6, 11, 14, Infinity), DENSITY_BASE = Float64Array.of(.03, .18, .5, .82, 1.15, 1.5), DENSITY_STEP = Float64Array.of(.03, .029, .03, .03, .03, .05), OLD_AGE$1 = 10;
function rollRockyKind({ rng: e, zone: d }) {
	return DWARF + e.weighted(ROCKY_ODDS[d]);
}
function rollSize$1({ rng: e, kind: d }) {
	return d === JOVIAN ? SMALL_JOVIAN + e.weighted(JOVIAN_ODDS$1) : e.randint({
		min: SMALLEST$1[d],
		max: LARGEST$1[d]
	});
}
function freezes(e) {
	return FREEZING$1.includes(e);
}
function pick({ rng: e, mix: { types: d, weights: f } }) {
	return d[e.weighted(f)];
}
function rollType$1({ rng: e, zone: d, kind: f, scorched: p }) {
	return p ? SCORCHED[f] : pick({
		rng: e,
		mix: MIXES[f][d]
	});
}
function kindOf(e) {
	return LARGEST$1.findIndex((d) => e <= d);
}
function rollDiameter({ rng: e, size: d }) {
	return e.uniform({
		min: MIN_KM[d],
		max: MAX_KM[d]
	});
}
function sizeWithin({ size: e, diameter: d }) {
	let f = e;
	for (; f > 0 && MIN_KM[f] > d;) f--;
	return f;
}
function _diameter({ rng: e, size: d }) {
	let f = e.random() ** (d === SMALL_JOVIAN ? SMALL_JOVIAN_SKEW : 1);
	return MIN_KM[d] + (MAX_KM[d] - MIN_KM[d]) * f;
}
function _volume(e) {
	let d = e / EARTH_KM;
	return d * d * d;
}
function massOf({ density: e, diameter: d }) {
	return e * _volume(d);
}
function densityOf({ mass: e, diameter: d }) {
	return e / _volume(d);
}
function gravity({ mass: e, diameter: d }) {
	return e / (d / EARTH_KM) ** 2;
}
function seedOf$1({ mass: e, diameter: d }) {
	return Math.floor(d + e * 0);
}
function _rockyGround({ rng: e, size: d, axis: f, luminosity: p, age: m }) {
	let g = p === 0 ? DICE.one(e) - 2 : ORBIT.numberOf(f) - ORBIT.numberOf(ORBIT.habitableAxis(p)), _ = DICE.two(e) + (g <= 2e-5 ? 1 : -1 - Math.floor(g + 2e-5));
	d <= 4 ? --_ : d >= 10 ? _ += 3 : d >= 6 && (_ += 1), m > OLD_AGE$1 && --_;
	let v = MATERIAL_MAX_ROLL.findIndex((e) => _ <= e);
	return {
		material: v,
		density: DENSITY_BASE[v] + DENSITY_STEP[v] * (DICE.two(e) - 2)
	};
}
function rollGround(e) {
	return e.size < SMALL_JOVIAN ? _rockyGround(e) : {
		material: ENVELOPE,
		density: e.rng.uniform({
			min: .08,
			max: .35
		})
	};
}
function settleMaterial({ material: e, spectral: d, ...f }) {
	return (e === MOSTLY_ROCK || e === ROCK_AND_METAL) && d >= SPECTRUM.F && RANDOM.create(RANDOM.seedToNumber(`carbon:${seedOf$1(f)}`)).random() < CARBON_CHANCE ? CARBON : e;
}
function roll$9(e) {
	let { rng: d, kind: f, size: p, axis: m, luminosity: h } = e;
	if (f === BELT$3) return EMPTY_BELT;
	let g = e.type === ANY_TYPE ? rollType$1({
		...e,
		zone: ORBIT.zone({
			luminosity: h,
			axis: m
		})
	}) : e.type, _ = _diameter({
		rng: d,
		size: p
	}), { material: v, density: y } = rollGround(e);
	return {
		type: g,
		diameter: _,
		mass: massOf({
			density: y,
			diameter: _
		}),
		material: v
	};
}
const PLANET = {
	KINDS,
	BELT: BELT$3,
	DWARF,
	TERRESTRIAL,
	HELIAN,
	JOVIAN,
	NO_SIZE,
	EMPTY_BELT,
	LARGEST_SEED_KM,
	SMALL_JOVIAN,
	LARGE_JOVIAN,
	TYPES: CATALOG.TYPES,
	ANY_TYPE,
	MELTBALL,
	EARTH_KM,
	MATERIALS,
	ICE: MOSTLY_ICE,
	ROCK: MOSTLY_ROCK,
	ROCK_AND_METAL,
	METAL: MOSTLY_METAL,
	ENVELOPE,
	CARBON,
	type: type$1,
	mix: mix$1,
	freezes,
	pick,
	kindOf,
	sizeWithin,
	rollRockyKind,
	rollSize: rollSize$1,
	rollType: rollType$1,
	rollDiameter,
	rollGround,
	settleMaterial,
	massOf,
	densityOf,
	gravity,
	seedOf: seedOf$1,
	roll: roll$9
};
var MOST_PER_GIANT = 18, MOST_PER_ROCKY = 6, ROUND_KM = 400, MIN_SHARE = .25, MAX_SHARE = .5, COUNT_LARGEST = Int8Array.of(0, 2, 9, 15, 16, 18), COUNT_DICE = Uint8Array.of(0, 1, 2, 2, 3, 4), COUNT_LESS = Uint8Array.of(0, 5, 8, 6, 7, 6), ASTEROID = PLANET.type("asteroid"), HEBEAN$1 = PLANET.type("hebean"), GEO_TIDAL$2 = PLANET.type("geo-tidal"), ARID$1 = PLANET.type("arid"), HELIAN_DWARFS = [
	PLANET.mix(["rockball", 15], ["hebean", 2], ["geo-tidal", 1]),
	PLANET.mix(["rockball", 5], ["geo-cyclic", 1]),
	PLANET.mix(["snowball", 2], ["rockball", 1])
], JOVIAN_DWARFS = [
	HELIAN_DWARFS[0],
	PLANET.mix(["rockball", 12], ["geo-cyclic", 3], ["hebean", 2], ["geo-tidal", 1]),
	PLANET.mix(["snowball", 18], ["rockball", 12], ["hebean", 3], ["geo-cyclic", 2], ["geo-tidal", 1])
], TEMPERATE$1 = PLANET.mix(["arid", 1], ["oceanic", 1], ["tectonic", 1]);
function rollCount({ rng: e, size: d, crowded: f }) {
	let p = COUNT_LARGEST.findIndex((e) => d <= e), m = COUNT_DICE[p];
	return Math.max(0, DICE.roll({
		rng: e,
		count: m,
		sides: 6
	}) - COUNT_LESS[p] - (f ? m : 0));
}
function _rollGiantMoonSize({ rng: e, parent: d }) {
	let f = DICE.one(e);
	if (f <= 3) return DICE.one(e);
	if (f <= 5) return DICE.two(e) - 2;
	let p = DICE.two(e) + 4;
	return p === PLANET.SMALL_JOVIAN ? d.size === PLANET.SMALL_JOVIAN ? p - 1 : d.size === PLANET.LARGE_JOVIAN && DICE.two(e) === 12 ? p + 1 : p : p;
}
function _rollSize({ rng: e, parent: d }) {
	let f = DICE.one(e);
	if (f <= 3) return {
		size: 0,
		twin: !1
	};
	let p = d.kind === PLANET.JOVIAN, m = f <= 5 ? e.randint({
		min: 0,
		max: 2
	}) : p ? _rollGiantMoonSize({
		rng: e,
		parent: d
	}) : d.size - 1 - DICE.one(e);
	if (!p && m === d.size - 2) {
		let f = DICE.two(e);
		if (f === 2) return {
			size: d.size - 1,
			twin: !0
		};
		if (f === 12) return {
			size: d.size,
			twin: !0
		};
	}
	return {
		size: m > d.size ? 0 : Math.max(0, m),
		twin: !1
	};
}
function isTwin({ parent: e, moon: d }) {
	return d.diameter > e.diameter * MAX_SHARE;
}
function _mirrored({ value: e, most: d }) {
	return e > d ? d * d / e : e;
}
function roll$8(e) {
	let { rng: d, parent: f } = e, { size: p, twin: m } = _rollSize(e), h = Math.min(e.largest, p), g = f.diameter * d.uniform({
		min: MIN_SHARE,
		max: MAX_SHARE
	}), _ = PLANET.rollDiameter({
		rng: d,
		size: h
	}), v = m ? _mirrored({
		value: _,
		most: f.diameter
	}) : Math.min(g, _), y = PLANET.sizeWithin({
		size: h,
		diameter: v
	}), { material: b, density: x } = PLANET.rollGround({
		...e,
		size: y
	}), S = PLANET.massOf({
		density: x,
		diameter: v
	});
	return {
		size: y,
		diameter: v,
		mass: m ? _mirrored({
			value: S,
			most: f.mass
		}) : S,
		material: b
	};
}
function rollType({ rng: e, parent: d, kind: f, size: p, diameter: m, zone: h, close: g, scorched: _ }) {
	if (m < ROUND_KM) return ASTEROID;
	if (!_ && f === PLANET.DWARF) {
		if (g && p >= 2) return p >= 4 ? GEO_TIDAL$2 : HEBEAN$1;
		if (d.kind === PLANET.JOVIAN) return PLANET.pick({
			rng: e,
			mix: JOVIAN_DWARFS[h]
		});
		if (d.kind === PLANET.HELIAN) return PLANET.pick({
			rng: e,
			mix: HELIAN_DWARFS[h]
		});
	}
	if (!_ && f === PLANET.TERRESTRIAL) {
		if (g && h === ORBIT.EPISTELLAR) return ARID$1;
		if (g || h === ORBIT.OUTER) return PLANET.pick({
			rng: e,
			mix: TEMPERATE$1
		});
	}
	return PLANET.rollType({
		rng: e,
		zone: h,
		kind: f,
		scorched: _
	});
}
const MOON$2 = {
	MOST_PER_GIANT,
	MOST_PER_ROCKY,
	rollCount,
	isTwin,
	roll: roll$8,
	rollType
};
var AIRS = [
	"vacuum",
	"trace",
	"breathable",
	"exotic",
	"corrosive",
	"insidious",
	"gas"
], VACUUM = 0, TRACE = 1, BREATHABLE = 2, EXOTIC = 3, CORROSIVE = 4, INSIDIOUS = 5, GAS$1 = 6, THICKNESSES = [
	"none",
	"very thin",
	"thin",
	"standard",
	"dense",
	"very dense",
	"unusual",
	"helium",
	"hydrogen"
], VERY_THIN = 1, THIN = 2, STANDARD = 3, DENSE = 4, VERY_DENSE = 5, UNUSUAL = 6, HELIUM$1 = 7, HYDROGEN$1 = 8, ODDITIES = [
	"none",
	"uneven",
	"layered",
	"high radiation",
	"steam",
	"storms",
	"tides",
	"seasonal"
], LAYERED = 2, STEAM$1 = 4, TIDES$1 = 6, HAZARDS = [
	"low oxygen",
	"high oxygen",
	"gas mix",
	"radioactive",
	"biologic",
	"particulates",
	"sulphur compounds",
	"occasionally corrosive"
], LOW_OXYGEN = 1, HIGH_OXYGEN = 2, GAS_MIX = 4, RADIOACTIVE = 8, BIOLOGIC = 16, PARTICULATES = 32, SULPHUR = 64, CORROSION = 128, MOST_HAZARDS = 3, CODES$1 = {
	CLEAN: 6,
	EXOTIC: 10,
	CORROSIVE: 11,
	INSIDIOUS: 12,
	ENVELOPE: 13,
	GIANT: 14,
	UNUSUAL: 15,
	HELIUM: 16,
	HYDROGEN: 17
}, AIR_CODES = Uint8Array.of(VACUUM, TRACE, BREATHABLE, CODES$1.EXOTIC, CODES$1.CORROSIVE, CODES$1.INSIDIOUS), FIRST_AIR_CODE = 2, SMALLEST_WITH_AIR = 2, AIR_THICKNESS = Uint8Array.of(VERY_THIN, VERY_THIN, THIN, THIN, STANDARD, STANDARD, DENSE, DENSE), AIR_TAINTED = Uint8Array.of(1, 0, 1, 0, 0, 1, 0, 1), EXOTIC_THICKNESS = Uint8Array.of(VERY_THIN, VERY_THIN, THIN, THIN, STANDARD, STANDARD, DENSE, DENSE, VERY_DENSE, VERY_DENSE, VERY_DENSE, VERY_DENSE, VERY_DENSE), EXOTIC_TAINTED = Uint8Array.of(1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1), CAUSTIC_ROLL = 12, CORROSIVE_MAX_ROLL = Float64Array.of(3, 5, 7, 10, Infinity), MIN_BAR = Float64Array.of(0, .1, .43, .7, 1.5, 2.5, .7, 100, 1e3), LEAST_TRACE_BAR = .001, MAX_BAR = Float64Array.of(9e-4, .42, .69, 1.49, 2.49, 10, 1.49, 1e3, 5e3), PRIMORDIAL_BAR = {
	min: 10,
	max: 3e3
}, SCORCHING = 473.15, HOT = 443.65, COLD = 204.65, FRIGID = 196.15, YOUNG_AGE$1 = .1, HEAVY = 1.2, WET = 5, TELLURIC$2 = PLANET.type("telluric"), PANTHALASSIC = PLANET.type("panthalassic"), plain = {
	oddity: 0,
	tainted: !1,
	caustic: !1
};
function _exotic({ rng: e, size: d, type: f, warmth: p }) {
	let m = DICE.two(e);
	d >= 2 && d <= 4 && (m -= 2), p >= HOT && (m -= 2), p <= COLD && (m += 2), f === TELLURIC$2 && (m += 4);
	let g = Math.max(2, Math.min(14, m)) - 2;
	return {
		air: EXOTIC,
		thickness: EXOTIC_THICKNESS[g],
		oddity: 0,
		tainted: EXOTIC_TAINTED[g] === 1,
		caustic: m === CAUSTIC_ROLL
	};
}
function _harsh({ rng: e, code: d, size: f, type: p, warmth: m }) {
	let g = d === CODES$1.INSIDIOUS, _ = DICE.two(e) + (g ? 2 : 0);
	return f <= 4 && (_ -= 3), f >= 8 && (_ += 2), m >= HOT && (_ += 4), m <= COLD && (_ -= 2), p === TELLURIC$2 && (_ += 4), {
		...plain,
		air: g ? INSIDIOUS : CORROSIVE,
		thickness: VERY_THIN + CORROSIVE_MAX_ROLL.findIndex((e) => _ <= e)
	};
}
function _oddity({ rng: e, type: d, gravity: f, liquid: p }) {
	let m = Float64Array.of(0, 1, 1, 1, 1, 1, 1, 1);
	return f <= HEAVY && (m[LAYERED] = 0), p < WET && (m[TIDES$1] = 0), (p < WET || d === PANTHALASSIC) && (m[STEAM$1] = 0), e.weighted(m);
}
function _envelope$1(e) {
	let { rng: d, type: f, warmth: p } = e, m = f === PANTHALASSIC ? 0 : 1, h = VERY_THIN + d.weighted(Float64Array.of(m, 0, 0, 0, 1, .5, m / 2, m / 4));
	if (h >= HELIUM$1) return {
		...plain,
		air: GAS$1,
		thickness: h
	};
	let g = p < FRIGID || p > SCORCHING || d.random() < 1 / 6 ? EXOTIC : BREATHABLE;
	return {
		...plain,
		air: g,
		thickness: h,
		oddity: h === UNUSUAL ? _oddity(e) : 0
	};
}
function _profile(e) {
	let { size: d, warmth: f } = e, p = f < FRIGID || f > SCORCHING, m = d <= 1 ? Math.min(e.code, TRACE) : e.code;
	if (m <= TRACE) return {
		...plain,
		air: m,
		thickness: 0
	};
	if (m < CODES$1.EXOTIC && !p) {
		let e = m - FIRST_AIR_CODE;
		return {
			...plain,
			air: BREATHABLE,
			thickness: AIR_THICKNESS[e],
			tainted: AIR_TAINTED[e] === 1
		};
	}
	return m <= CODES$1.EXOTIC ? _exotic(e) : m <= CODES$1.INSIDIOUS ? _harsh(e) : m === CODES$1.ENVELOPE ? _envelope$1(e) : m === CODES$1.UNUSUAL ? {
		...plain,
		air: EXOTIC,
		thickness: UNUSUAL,
		oddity: _oddity(e)
	} : {
		...plain,
		air: GAS$1,
		thickness: HYDROGEN$1
	};
}
function _hazards$1({ rng: e, age: d, air: f, thickness: p }) {
	let m = f === BREATHABLE, g = f === GAS$1 || d < YOUNG_AGE$1, _ = m && p >= THIN && p <= DENSE, v = m && p === THIN ? -2 : m && p === DENSE ? 2 : 0, y = 0;
	for (let d = 0; d < MOST_HAZARDS; d++) {
		let f = DICE.two(e) + v, p = _ && d === 0;
		if (f <= 2 ? y |= p ? LOW_OXYGEN : GAS_MIX : f >= 12 ? y |= p ? HIGH_OXYGEN : GAS_MIX : f === 3 || f === 11 ? y |= RADIOACTIVE : f === 4 || f === 9 ? y |= g ? GAS_MIX : BIOLOGIC : f === 6 || f === 10 ? y |= PARTICULATES : y |= f === 8 ? SULPHUR : GAS_MIX, f !== 10) break;
	}
	return y;
}
function _pressure({ rng: e, type: d, air: f, thickness: p, oddity: m }) {
	if (f === TRACE) return e.uniform({
		min: LEAST_TRACE_BAR,
		max: .09
	});
	if (m === STEAM$1) return e.uniform({
		min: 2.5,
		max: 5
	});
	let h = d === PANTHALASSIC && (p === STANDARD || p === UNUSUAL) ? 1 : MIN_BAR[p];
	return e.uniform({
		min: h,
		max: MAX_BAR[p]
	});
}
function roll$7(e) {
	let d = {
		...e,
		..._profile(e)
	}, { air: f, thickness: p, oddity: m, tainted: h, caustic: g } = d, _ = g ? GAS_MIX | CORROSION : h ? _hazards$1(d) : 0;
	return e.irradiated && f !== VACUUM && f !== TRACE && (_ |= RADIOACTIVE), {
		air: f,
		thickness: p,
		oddity: m,
		hazards: _,
		pressure: _pressure(d)
	};
}
function thinned({ air: e, hazards: d, pressure: f }) {
	return f < LEAST_TRACE_BAR ? {
		air: VACUUM,
		thickness: 0,
		oddity: 0,
		hazards: 0,
		pressure: f
	} : f < MIN_BAR[VERY_THIN] ? {
		air: TRACE,
		thickness: 0,
		oddity: 0,
		hazards: 0,
		pressure: f
	} : {
		air: e === BREATHABLE ? EXOTIC : e,
		thickness: MIN_BAR.subarray(0, UNUSUAL).findLastIndex((e) => e <= f),
		oddity: 0,
		hazards: d & ~(LOW_OXYGEN | HIGH_OXYGEN),
		pressure: f
	};
}
function primordial(e) {
	return {
		air: GAS$1,
		thickness: HYDROGEN$1,
		oddity: 0,
		hazards: 0,
		pressure: Math.exp(e.uniform({
			min: Math.log(PRIMORDIAL_BAR.min),
			max: Math.log(PRIMORDIAL_BAR.max)
		}))
	};
}
function youthCode({ rng: e, size: d, protostar: f }) {
	if (d < SMALLEST_WITH_AIR) return VACUUM;
	let p = DICE.two(e) - 7 + d + (f ? 4 : 2);
	return p >= 16 ? CODES$1.HYDROGEN : p >= 13 ? CODES$1.UNUSUAL : p >= (f ? 6 : 8) ? CODES$1.INSIDIOUS : p >= FIRST_AIR_CODE ? CODES$1.EXOTIC : Math.max(VACUUM, p);
}
function codeOf({ air: e, thickness: d, tainted: f }) {
	return e === GAS$1 ? d === HELIUM$1 ? CODES$1.HELIUM : CODES$1.HYDROGEN : d === UNUSUAL ? CODES$1.UNUSUAL : e === BREATHABLE ? d === VERY_DENSE ? CODES$1.ENVELOPE : FIRST_AIR_CODE + AIR_THICKNESS.findIndex((e, p) => e === d && AIR_TAINTED[p] === Number(f)) : AIR_CODES[e];
}
function hazardNames(e) {
	return HAZARDS.filter((d, f) => e & 1 << f);
}
const ATMOSPHERE = {
	AIRS,
	VACUUM,
	TRACE,
	BREATHABLE,
	EXOTIC,
	CORROSIVE,
	INSIDIOUS,
	GAS: GAS$1,
	THICKNESSES,
	VERY_THIN,
	VERY_DENSE,
	UNUSUAL,
	HELIUM: HELIUM$1,
	ODDITIES,
	STEAM: STEAM$1,
	HAZARDS,
	LOW_OXYGEN,
	HIGH_OXYGEN,
	BIOLOGIC,
	GAS_MIX,
	SULPHUR,
	CODES: CODES$1,
	roll: roll$7,
	thinned,
	primordial,
	youthCode,
	codeOf,
	hazardNames
};
var CHEMISTRIES = [
	"none",
	"water",
	"ammonia",
	"methane",
	"sulfur",
	"chlorine"
], NONE$7 = 0, WATER = 1, AMMONIA$1 = 2, METHANE$1 = 3, SULFUR$1 = 4, CHLORINE$1 = 5, ROCK = 0, ICE = 1, GAS = 2, FULL = 10, DEEP = 11, MOLTEN$1 = 12, CORE = 13, { CODES } = ATMOSPHERE, clamp = (e, d, f) => Math.max(d, Math.min(f, e));
function _cold({ rng: e, zone: d, shift: f, wettest: p }) {
	let m = DICE.one(e) + (d === ORBIT.OUTER ? 2 : 0) + f;
	return m <= p ? WATER : m <= p + 2 ? AMMONIA$1 : METHANE$1;
}
function _rich(e) {
	let d = DICE.two(e);
	return d <= 8 ? WATER : d <= 11 ? SULFUR$1 : CHLORINE$1;
}
function _foul(e) {
	return e.random() < .8 ? CODES.EXOTIC : CODES.CORROSIVE;
}
function _air$1({ rng: e, size: d, chemistry: f }) {
	return f === WATER ? clamp(DICE.two(e) - 7 + d, 2, 9) : _foul(e);
}
function roll$6({ rng: e, type: d, size: f, zone: p, spectral: m, home: g = !1, chlorinated: _ = !1 }) {
	if (g) return {
		code: CODES.CLEAN,
		liquid: e.randint({
			min: 5,
			max: 9
		}),
		chemistry: WATER,
		crust: ROCK
	};
	let v = {
		chemistry: NONE$7,
		crust: ROCK
	}, y = m === SPECTRUM.K ? 2 : m === SPECTRUM.M ? 4 : 0;
	switch (PLANET.TYPES[d]) {
		case "acheronian":
		case "asphodelian": return {
			...v,
			code: 1,
			liquid: 0
		};
		case "asteroid belt":
		case "asteroid":
		case "stygian": return {
			...v,
			code: 0,
			liquid: 0
		};
		case "chthonian": return {
			code: 1,
			liquid: 0,
			chemistry: NONE$7,
			crust: GAS
		};
		case "jovian": return {
			code: CODES.GIANT,
			liquid: CORE,
			chemistry: NONE$7,
			crust: GAS
		};
		case "meltball":
		case "proto-dwarf":
		case "proto-terrestrial":
		case "proto-helian": return {
			...v,
			code: 1,
			liquid: MOLTEN$1
		};
		case "telluric": return {
			...v,
			code: e.randint({
				min: 1,
				max: 3
			}) === 1 ? CODES.CORROSIVE : CODES.INSIDIOUS,
			liquid: 0
		};
		case "jani-lithic": return {
			...v,
			code: DICE.one(e) <= 3 ? 0 : _foul(e),
			liquid: 0
		};
		case "helian": return {
			...v,
			code: CODES.ENVELOPE,
			liquid: DICE.one(e) <= 2 ? 0 : DICE.two(e) - 2
		};
		case "hebean": return {
			...v,
			code: DICE.one(e) + f - 6 >= 2 ? CODES.EXOTIC : 1,
			liquid: clamp(DICE.two(e) + f - 11, 0, DEEP)
		};
		case "rockball": return {
			...v,
			code: 0,
			liquid: clamp(DICE.two(e) + f - 11 + 2 * (p - ORBIT.INNER), 0, FULL)
		};
		case "snowball": {
			let d = _cold({
				rng: e,
				zone: p,
				shift: 0,
				wettest: 4
			});
			return {
				code: DICE.one(e) <= 4 ? 0 : 1,
				liquid: DICE.one(e) <= 2 ? FULL : Math.max(1, DICE.two(e) - 2),
				chemistry: d,
				crust: ICE
			};
		}
		case "geo-cyclic": {
			let d = _cold({
				rng: e,
				zone: p,
				shift: 0,
				wettest: 4
			}), m = DICE.one(e) > 3 ? _foul(e) : 1;
			return {
				code: m,
				liquid: clamp(DICE.two(e) + f - 7 - (m === 1 ? 4 : 0), 0, FULL),
				chemistry: d,
				crust: ROCK
			};
		}
		case "geo-tidal": {
			let d = _cold({
				rng: e,
				zone: p,
				shift: p === ORBIT.EPISTELLAR ? -2 : 0,
				wettest: 4
			});
			return {
				code: _air$1({
					rng: e,
					size: f,
					chemistry: d
				}),
				liquid: DICE.roll({
					rng: e,
					count: 2,
					sides: 3
				}) - 2,
				chemistry: d,
				crust: d === METHANE$1 ? ICE : ROCK
			};
		}
		case "arid": {
			let d = _cold({
				rng: e,
				zone: p,
				shift: y,
				wettest: 6
			});
			return {
				code: _air$1({
					rng: e,
					size: f,
					chemistry: d
				}),
				liquid: e.randint({
					min: 1,
					max: 3
				}),
				chemistry: d,
				crust: ROCK
			};
		}
		case "vesperian": {
			let d = _ ? CHLORINE$1 : WATER;
			return {
				code: _air$1({
					rng: e,
					size: f,
					chemistry: d
				}),
				liquid: Math.max(1, DICE.two(e) - 2),
				chemistry: d,
				crust: ROCK
			};
		}
		case "oceanic": {
			let d = _cold({
				rng: e,
				zone: p,
				shift: y,
				wettest: 6
			}), m = DICE.one(e);
			return {
				code: d === WATER ? clamp(DICE.two(e) + f - 6 - y / 2, 2, 12) : m === 1 ? 1 : m <= 4 ? CODES.EXOTIC : CODES.INSIDIOUS,
				liquid: e.random() < 5 / 6 ? FULL : DEEP,
				chemistry: d,
				crust: ROCK
			};
		}
		case "panthalassic": {
			let d = DICE.one(e) + y <= 6 ? _rich(e) : METHANE$1;
			return {
				code: Math.min(DICE.one(e) + 8, CODES.ENVELOPE),
				liquid: DEEP,
				chemistry: d,
				crust: ROCK
			};
		}
		case "tectonic": {
			let d = _cold({
				rng: e,
				zone: p,
				shift: y,
				wettest: 6
			}), m = d === WATER ? _rich(e) : d;
			return {
				code: _air$1({
					rng: e,
					size: f,
					chemistry: m
				}),
				liquid: e.randint({
					min: 4,
					max: 9
				}),
				chemistry: m,
				crust: ROCK
			};
		}
	}
}
const MAKEUP = {
	CHEMISTRIES,
	WATER,
	AMMONIA: AMMONIA$1,
	METHANE: METHANE$1,
	SULFUR: SULFUR$1,
	CHLORINE: CHLORINE$1,
	ICE,
	GAS,
	FULL,
	DEEP,
	MOLTEN: MOLTEN$1,
	CORE,
	roll: roll$6
};
var STAGES$1 = [
	"sterile",
	"prebiotic chemistry",
	"simple microbes",
	"complex microbes",
	"multicellular beginnings",
	"small visible life",
	"large visible life",
	"complex ecosystems",
	"social species",
	"near sapience",
	"sapience"
], STERILE = 0, PREBIOTIC = 1, NEAR_SAPIENCE = 9, SAPIENCE = 10, COMPLEX$1 = 7, SIMPLEST_LARGE = 6, ECOLOGIES = [
	"none",
	"remnants",
	"engineered",
	"miscible",
	"hybrid",
	"immiscible",
	"homeworld"
], NONE$6 = 0, REMNANTS = 1, ENGINEERED = 2, MISCIBLE = 3, HOMEWORLD$1 = 6, FACTORS$1 = [
	"Air",
	"Oxygen",
	"Hydrosphere",
	"System age",
	"Average temperature",
	"Coldest season",
	"Hottest season",
	"Buried oceans"
], AIR = 0, OXYGEN$1 = 1, HYDROSPHERE = 2, AGE$1 = 3, AVERAGE = 4, COLDEST = 5, HOTTEST = 6, BURIED = 7, AIR_MODIFIER$1 = Int8Array.of(-6, -4, 0, -3, -5, -6, -5), BREATHABLE_MODIFIER = Int8Array.of(0, -3, -2, 0, 2, 2, -5), LIQUID_MODIFIER$1 = Int8Array.of(-4, -2, -2, -2, 0, 0, 1, 1, 1, 2, 2, 2, 0, -4), AGE_MODIFIER = Int8Array.of(-10, -8, -4, -2), CHILLING$1 = 253, SWELTERING$2 = 323, TEMPERATE = {
	from: 279,
	to: 303
}, FROZEN = 223, YOUNGEST = .1, STRIPPED_CHANCE = .8, REMNANT_CHANCE = .05, ENGINEERED_CHANCE = .002;
function isTemperate(e) {
	return e >= TEMPERATE.from && e <= TEMPERATE.to;
}
function modifiers$1({ air: e, thickness: d, hazards: f, liquid: p, kelvin: m, hottest: h, coldest: g, age: _ }) {
	let v = new Int8Array(FACTORS$1.length);
	return v[AIR] = e === ATMOSPHERE.BREATHABLE ? BREATHABLE_MODIFIER[d] : AIR_MODIFIER$1[e], v[OXYGEN$1] = f & ATMOSPHERE.LOW_OXYGEN ? -1 : 0, v[HYDROSPHERE] = LIQUID_MODIFIER$1[p], v[AGE$1] = AGE_MODIFIER[Math.floor(_)] ?? 0, v[AVERAGE] = m < CHILLING$1 || m > SWELTERING$2 ? -4 : isTemperate(m) ? 2 : 0, v[COLDEST] = g < CHILLING$1 ? -2 : 0, v[HOTTEST] = h > SWELTERING$2 ? -2 : 0, v[BURIED] = m <= FROZEN && p > 1 && p < MAKEUP.FULL ? 2 : 0, v;
}
function chance$1(e) {
	return e.age < YOUNGEST ? 0 : DICE.odds(3 - modifiers$1(e).reduce((e, d) => e + d, 0));
}
function _ecology({ rng: e, life: d, oxygen: f }) {
	return f ? MISCIBLE + e.weighted(d < SIMPLEST_LARGE ? Float64Array.of(2, 1, 2) : Float64Array.of(1, 2, 2)) : MISCIBLE + 2;
}
function roll$5(e) {
	let { rng: d, air: f, thickness: p, hazards: m, age: g, scorched: _ } = e, v = f === ATMOSPHERE.BREATHABLE && p !== ATMOSPHERE.UNUSUAL, y = DICE.two(d) - 2, b = Math.max(STERILE, modifiers$1(e).reduce((e, d) => e + d, y));
	b > SAPIENCE && (b = d.randint({
		min: 0,
		max: 8
	})), g < YOUNGEST && (b = STERILE), b === STERILE && m & (ATMOSPHERE.BIOLOGIC | ATMOSPHERE.LOW_OXYGEN | ATMOSPHERE.HIGH_OXYGEN) && (b = PREBIOTIC);
	let x = v && b === STERILE && d.random() <= STRIPPED_CHANCE, S = v && p < ATMOSPHERE.VERY_DENSE;
	b >= NEAR_SAPIENCE && !S && (b = d.randint({
		min: 2,
		max: 8
	})), b >= SAPIENCE && d.random() > .8 && (b = d.randint({
		min: 2,
		max: 8
	}));
	let C = {
		life: b,
		luck: y,
		air: x ? ATMOSPHERE.EXOTIC : f
	};
	return (_ || d.random() < REMNANT_CHANCE) && b > STERILE ? {
		...C,
		ecology: REMNANTS
	} : b < COMPLEX$1 && d.random() < ENGINEERED_CHANCE ? {
		...C,
		life: d.randint({
			min: 2,
			max: 8
		}),
		ecology: ENGINEERED
	} : {
		...C,
		ecology: b > STERILE ? _ecology({
			rng: d,
			life: b,
			oxygen: v
		}) : NONE$6
	};
}
const BIOSPHERE = {
	STAGES: STAGES$1,
	STERILE,
	SAPIENCE,
	ECOLOGIES,
	NONE: NONE$6,
	ENGINEERED,
	HOMEWORLD: HOMEWORLD$1,
	FACTORS: FACTORS$1,
	isTemperate,
	modifiers: modifiers$1,
	chance: chance$1,
	roll: roll$5
};
var NEUTRON_ODDS = Float64Array.of(75, 20, 5), HEAVIEST_COMPANION_SHARE = .9, KM_PER_SUN = 14e5, EVENT_HORIZON_KM = 2 * 2.953, DISK_HORIZONS = 1e6;
function type({ rng: e, spectral: d }) {
	return {
		spectral: d,
		luminosityClass: d === SPECTRUM.NEUTRON_STAR ? SPECTRUM.ORDINARY + e.weighted(NEUTRON_ODDS) : SPECTRUM.V,
		subtype: e.randint({
			min: 0,
			max: 9
		})
	};
}
function _blackHoleMass(e) {
	let d = DICE.one(e);
	return 1.1 + (d + (d === 6 ? _blackHoleMass(e) : 0)) + e.randint({
		min: 1,
		max: 10
	}) / 10;
}
function mass({ rng: e, spectral: d, parentMass: f }) {
	if (d === SPECTRUM.BLACK_HOLE) return _blackHoleMass(e);
	if (d === SPECTRUM.WHITE_DWARF) return Math.min((DICE.two(e) - 1) / 10 + e.randint({
		min: 1,
		max: 10
	}) / 100, f * HEAVIEST_COMPANION_SHARE);
	let p = DICE.one(e);
	return 1 + p / 10 + (p === 6 ? (DICE.one(e) - 1) / 10 : 0);
}
function temperature({ rng: e, spectral: d, mass: f }) {
	return d === SPECTRUM.BLACK_HOLE ? 0 : e.randint({
		min: 1e3,
		max: 4e4
	}) * f / .6;
}
function diameter({ rng: e, spectral: d, mass: f }) {
	return d === SPECTRUM.WHITE_DWARF ? .01 / f : d === SPECTRUM.NEUTRON_STAR ? (19 + DICE.one(e)) / KM_PER_SUN : EVENT_HORIZON_KM * DISK_HORIZONS / KM_PER_SUN * f * e.uniform({
		min: .75,
		max: 1.25
	});
}
function diskLuminosity(e) {
	return e.uniform({
		min: .01,
		max: 10
	});
}
const REMNANT = {
	type,
	mass,
	temperature,
	diameter,
	diskLuminosity
};
var OTHER = 0, UNRELATED = 1, LESSER = 2, SIBLING = 3, TWIN = 4, WIDE_METHODS = Uint8Array.of(OTHER, OTHER, UNRELATED, UNRELATED, UNRELATED, LESSER, LESSER, SIBLING, SIBLING, TWIN, TWIN), CLOSE_METHODS = Uint8Array.of(OTHER, OTHER, UNRELATED, UNRELATED, LESSER, LESSER, SIBLING, SIBLING, TWIN, TWIN, TWIN), REMNANT_METHODS = Uint8Array.of(OTHER, OTHER, UNRELATED, UNRELATED, UNRELATED, UNRELATED, UNRELATED, LESSER, LESSER, TWIN, TWIN), OTHER_TYPES = Uint8Array.of(SPECTRUM.NEUTRON_STAR, SPECTRUM.WHITE_DWARF, SPECTRUM.WHITE_DWARF, SPECTRUM.WHITE_DWARF, SPECTRUM.WHITE_DWARF, SPECTRUM.WHITE_DWARF, SPECTRUM.L, SPECTRUM.L, SPECTRUM.L, SPECTRUM.L, SPECTRUM.L), LIGHTEST_REMNANT = Float64Array.of(.11, 1.1, 2.2), MASS_RETRIES = 4;
function _typed(e) {
	return {
		...e,
		fixedMass: 0,
		massShare: 1
	};
}
function _lookup({ rng: e, table: d, modifier: f }) {
	return d[Math.max(0, Math.min(d.length - 1, DICE.two(e) + f - 2))];
}
function _other({ rng: e, modifier: d }) {
	let f = _lookup({
		rng: e,
		table: OTHER_TYPES,
		modifier: d
	});
	return f === SPECTRUM.L ? SPECTRUM.rollBrownDwarf(e) : REMNANT.type({
		rng: e,
		spectral: f
	});
}
function _lesser({ rng: e, parent: d }) {
	if (d.spectral === SPECTRUM.WHITE_DWARF) return SPECTRUM.rollBrownDwarf(e);
	if (SPECTRUM.isRemnant(d.spectral)) return REMNANT.type({
		rng: e,
		spectral: d.spectral - 1
	});
	let f = e.randint({
		min: 0,
		max: 9
	});
	return d.spectral === SPECTRUM.M && f > d.subtype ? SPECTRUM.rollBrownDwarf(e) : {
		spectral: Math.min(d.spectral + 1, SPECTRUM.M),
		luminosityClass: d.luminosityClass === SPECTRUM.IV ? SPECTRUM.V : d.luminosityClass,
		subtype: f
	};
}
function _sibling({ rng: e, parent: d }) {
	let { spectral: f, luminosityClass: p } = d, m = DICE.one(e);
	if (SPECTRUM.isRemnant(f)) return {
		..._typed(d),
		fixedMass: Math.max(d.mass * (1 - m / 10), LIGHTEST_REMNANT[f - SPECTRUM.WHITE_DWARF])
	};
	let g = d.subtype + m;
	if (g <= 9) return _typed({
		spectral: f,
		luminosityClass: p,
		subtype: g
	});
	let _ = SPECTRUM.isBrownDwarf(f) ? SPECTRUM.Y : SPECTRUM.M;
	return _typed({
		spectral: Math.min(f + 1, _),
		luminosityClass: p,
		subtype: g - 10
	});
}
function _twin({ rng: e, parent: d }) {
	let f = 1 - (DICE.one(e) - 1) / 100;
	return SPECTRUM.isRemnant(d.spectral) ? {
		..._typed(d),
		fixedMass: d.mass * f
	} : {
		..._typed(d),
		massShare: f
	};
}
function _unrelated({ rng: e, parent: d }) {
	let f = SPECTRUM.roll(e);
	return SPECTRUM.isRemnant(d.spectral) ? f : f.spectral < d.spectral || f.spectral === d.spectral && f.subtype < d.subtype || SPECTRUM.mass(f) > d.mass ? _lesser({
		rng: e,
		parent: d
	}) : f;
}
function _once({ rng: e, parent: d, close: f }) {
	if (SPECTRUM.isBrownDwarf(d.spectral)) return _sibling({
		rng: e,
		parent: d
	});
	let p = d.luminosityClass === SPECTRUM.III || d.luminosityClass === SPECTRUM.IV ? -1 : 0, m = _lookup({
		rng: e,
		table: SPECTRUM.isRemnant(d.spectral) ? REMNANT_METHODS : f ? CLOSE_METHODS : WIDE_METHODS,
		modifier: p
	});
	return m === OTHER ? _typed(_other({
		rng: e,
		modifier: p
	})) : m === UNRELATED ? _typed(_unrelated({
		rng: e,
		parent: d
	})) : m === LESSER ? _typed(_lesser({
		rng: e,
		parent: d
	})) : m === SIBLING ? _sibling({
		rng: e,
		parent: d
	}) : _twin({
		rng: e,
		parent: d
	});
}
function roll$4(e) {
	let { rng: d, parent: f } = e, p = _once(e);
	if (SPECTRUM.isRemnant(f.spectral)) return p;
	for (let e = 0; e < MASS_RETRIES; e++) {
		if (!SPECTRUM.isMainSequence(p.spectral) || SPECTRUM.mass(p) * p.massShare <= f.mass) return p;
		p = _typed(_lesser({
			rng: d,
			parent: f
		}));
	}
	return _typed(SPECTRUM.rollBrownDwarf(d));
}
const COMPANION = { roll: roll$4 };
var PRIMARY = 0, EPISTELLAR = 1, INNER$2 = 2, OUTER = 3, DISTANT = 4, NO_PARENT = -1, AU_PER_SOLAR_RADIUS = 13914e5 / 1496e8 / 2, SUN_KELVIN = 5772, EXOTIC_CHANCE = .05, EXOTIC_TYPES = Uint8Array.of(SPECTRUM.L, SPECTRUM.T, SPECTRUM.Y, SPECTRUM.WHITE_DWARF, SPECTRUM.NEUTRON_STAR, SPECTRUM.BLACK_HOLE), EXOTIC_ODDS = Float64Array.of(.1 / 3, .1 / 3, .1 / 3, .5, .1, .1), COOLEST_SUBTYPE = 5, OLDEST = 14, SETTLED_AGE = 3, SETTLED_MAX_AGE = 8, YOUNG_CHANCE = .01, PROTOSTAR_SHARE = .25, PROTOSTAR_AGE = .01, PROTOSTAR_MAX_MASS = 8, PRIMORDIAL_AGE = .1;
function _share$1(e) {
	return e.uniform({
		min: .1,
		max: .9
	});
}
function _capAge({ rng: e, age: d }) {
	return d > OLDEST ? e.uniform({
		min: OLDEST - 1,
		max: OLDEST
	}) : d;
}
function _sinceDeath({ rng: e, mass: d }) {
	return DICE.one(e) * 2 + DICE.roll({
		rng: e,
		count: 2,
		sides: 3
	}) * d - 2 + _share$1(e);
}
function _primaryType({ rng: e, sunlike: d }) {
	if (d) return {
		...SPECTRUM.rollSunlike(e),
		fixedMass: 0,
		massShare: 1
	};
	let f = SPECTRUM.roll(e);
	if (e.random() > 1 - EXOTIC_CHANCE) {
		let d = EXOTIC_TYPES[e.weighted(EXOTIC_ODDS)];
		f = REMNANT.type({
			rng: e,
			spectral: d
		});
	}
	return {
		...f,
		fixedMass: 0,
		massShare: 1
	};
}
function _primaryAge({ rng: e, stars: d, star: f, sunlike: p }) {
	let m = {
		spectral: d.spectral[f],
		luminosityClass: d.luminosityClass[f],
		subtype: d.subtype[f]
	}, g = d.mass[f], _ = SPECTRUM.isRemnant(m.spectral), v = DICE.one(e) * 2 + DICE.roll({
		rng: e,
		count: 1,
		sides: 3
	}) - 2 + _share$1(e), y = 10 / SPECTRUM.mass({
		...m,
		luminosityClass: SPECTRUM.V
	}) ** 2.5;
	if (p) return e.uniform({
		min: SETTLED_AGE,
		max: Math.min(SETTLED_MAX_AGE, y)
	});
	g > .9 && !_ && (v = y * _share$1(e));
	let b = y / (4 + SPECTRUM.mass({
		...m,
		luminosityClass: SPECTRUM.IV
	}));
	m.luminosityClass === SPECTRUM.IV && (v = y + b * _share$1(e)), m.luminosityClass === SPECTRUM.III && (v = y + b + y / (10 * g ** 3) * _share$1(e)), _ && (v += _sinceDeath({
		rng: e,
		mass: g
	}));
	let x = m.luminosityClass === SPECTRUM.V || m.luminosityClass === SPECTRUM.VI;
	return !_ && x && e.random() < YOUNG_CHANCE && (v = e.random() < PROTOSTAR_SHARE ? PROTOSTAR_AGE / DICE.roll({
		rng: e,
		count: 2,
		sides: 10
	}) : e.uniform({
		min: PROTOSTAR_AGE,
		max: PRIMORDIAL_AGE
	})), _capAge({
		rng: e,
		age: v
	});
}
function _companionAge({ rng: e, stars: d, star: f }) {
	let p = d.mass[f];
	return SPECTRUM.isRemnant(d.spectral[f]) ? _capAge({
		rng: e,
		age: 10 / p ** 2.5 * _share$1(e) + _sinceDeath({
			rng: e,
			mass: p
		})
	}) : d.age[d.parent[f]];
}
function radius({ stars: e, star: d }) {
	return e.diameter[d] * AU_PER_SOLAR_RADIUS;
}
function roll$3(e) {
	let { rng: d, stars: f, star: p } = e, m = f.parent[p], h = m === NO_PARENT, g = h ? _primaryType(e) : COMPANION.roll({
		rng: d,
		close: f.role[p] === EPISTELLAR,
		parent: {
			spectral: f.spectral[m],
			luminosityClass: f.luminosityClass[m],
			subtype: f.subtype[m],
			mass: f.mass[m]
		}
	}), { spectral: _, fixedMass: v, massShare: y } = g;
	_ === SPECTRUM.Y && g.subtype > COOLEST_SUBTYPE && (g.subtype = d.randint({
		min: 0,
		max: COOLEST_SUBTYPE
	}));
	let b = SPECTRUM.isRemnant(_), x = v || (() => b ? REMNANT.mass({
		rng: d,
		spectral: _,
		parentMass: h ? Infinity : f.mass[m]
	}) : SPECTRUM.mass(g) * y)(), S = b ? REMNANT.temperature({
		rng: d,
		spectral: _,
		mass: x
	}) : SPECTRUM.temperature(g), C = b ? REMNANT.diameter({
		rng: d,
		spectral: _,
		mass: x
	}) : SPECTRUM.diameter(g) * y;
	f.spectral[p] = _, f.luminosityClass[p] = g.luminosityClass, f.subtype[p] = g.subtype, f.mass[p] = x, f.temperature[p] = S, f.diameter[p] = C, f.luminosity[p] = _ === SPECTRUM.BLACK_HOLE ? REMNANT.diskLuminosity(d) : C ** 2 * (S / SUN_KELVIN) ** 4, f.cleared[p] = Math.max(SPECTRUM.cleared(g), radius({
		stars: f,
		star: p
	})), f.age[p] = h ? _primaryAge(e) : _companionAge(e);
}
function _lobeFloor({ stars: e, a: d, b: f }) {
	let p = e.mass[d] / e.mass[f], m = .49 * p ** (2 / 3) / (.6 * p ** (2 / 3) + Math.log(1 + Math.cbrt(p)));
	return radius({
		stars: e,
		star: d
	}) / m;
}
function closestPass({ stars: e, a: d, b: f }) {
	return Math.max(_lobeFloor({
		stars: e,
		a: d,
		b: f
	}), _lobeFloor({
		stars: e,
		a: f,
		b: d
	}));
}
function isProtostar({ stars: e, star: d }) {
	return e.age[d] < PROTOSTAR_AGE && e.mass[d] < PROTOSTAR_MAX_MASS;
}
function isPrimordial({ stars: e, star: d }) {
	return e.age[d] < PRIMORDIAL_AGE && !isProtostar({
		stars: e,
		star: d
	});
}
const STAR$2 = {
	PRIMARY,
	EPISTELLAR,
	INNER: INNER$2,
	OUTER,
	DISTANT,
	NO_PARENT,
	roll: roll$3,
	radius,
	closestPass,
	isProtostar,
	isPrimordial
};
var METAL_BASE = Uint8Array.of(60, 50, 40, 25, 15, 5, 0, 5, 5, 0, 0, 0, 0), METAL_DIE = Float64Array.of(5, 5, 5, 5, 5, 5, 5, 2, 1, 1, 1, .5, 0), STONE_BASE = Uint8Array.of(0, 5, 15, 30, 35, 40, 40, 35, 30, 15, 5, 5, 0), STONE_DIE = Float64Array.of(5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 2, 1), CARBON_BASE = Uint8Array.of(0, 0, 0, 0, 5, 5, 0, 10, 20, 40, 50, 60, 70), CARBON_DIE = Float64Array.of(0, .5, 1, 1, 1, 2, 5, 5, 5, 5, 5, 5, 5), LAST_ROW = METAL_BASE.length - 1, MAX_HALF_WIDTH = .25, SNOW_KELVIN = 170, DEEP_FROST_KELVIN = 80, LEAST_FROZEN = .6, MOST_FROZEN = .95, MIN_RICHNESS = 2, MAX_RICHNESS = 12;
function create$5(e) {
	return {
		count: 0,
		body: new Uint16Array(e),
		inner: new Float64Array(e),
		outer: new Float64Array(e),
		metal: new Uint8Array(e),
		stone: new Uint8Array(e),
		carbon: new Uint8Array(e),
		ice: new Uint8Array(e),
		bulk: new Uint8Array(e),
		richness: new Uint8Array(e)
	};
}
function _share({ rng: e, base: d, die: f, row: p }) {
	return d[p] + Math.ceil(DICE.one(e) * f[p]);
}
function _compose({ rng: e, belts: d, regions: f, region: p, axis: m }) {
	let g = d.count, _ = ORBIT.numberOf(m) - ORBIT.numberOf(ORBIT.habitableAxis(f.luminosity[p])), v = _ < -2e-5 ? -4 : _ > 2.00002 ? 4 : 0, y = Math.max(0, Math.min(LAST_ROW, DICE.two(e) + v)), b = _share({
		rng: e,
		base: METAL_BASE,
		die: METAL_DIE,
		row: y
	}), x = _share({
		rng: e,
		base: STONE_BASE,
		die: STONE_DIE,
		row: y
	}), S = _share({
		rng: e,
		base: CARBON_BASE,
		die: CARBON_DIE,
		row: y
	}), C = Math.max(0, b + x + S - 100);
	d.metal[g] = Math.max(0, b - C), d.stone[g] = x - Math.max(0, C - b), d.carbon[g] = S;
}
function _freeze({ belts: e, regions: d, region: f, axis: p }) {
	let m = e.count, h = ORBIT.kelvin({
		luminosity: d.luminosity[f],
		axis: p
	});
	if (h >= SNOW_KELVIN) return;
	let g = Math.min(1, (SNOW_KELVIN - h) / (SNOW_KELVIN - DEEP_FROST_KELVIN)), _ = LEAST_FROZEN + (MOST_FROZEN - LEAST_FROZEN) * g, v = 100 - e.metal[m] - e.stone[m], y = Math.round(v * _);
	e.ice[m] = y, e.carbon[m] = Math.min(e.carbon[m], v - y);
}
function _spread$1({ rng: e, belts: d, regions: f, region: p, axis: m, spread: g, besideGiant: _, outermost: v, vast: y }) {
	let b = d.count, x = (_ ? -1 : 0) + (v ? 3 : 0), S = y ? 2 : 1, C = (g || DICE.two(e) / 10) * (DICE.two(e) + x) * S / 20, w = MAX_HALF_WIDTH * S, E = ORBIT.numberOf(m);
	d.inner[b] = Math.max(f.innermost[p], m * (1 - w), ORBIT.axisOf(E - C)), d.outer[b] = Math.min(f.outermost[p], m * (1 + w), ORBIT.axisOf(E + C));
}
function add$1(e) {
	let { rng: d, belts: f, body: p, age: m } = e, g = f.count;
	_compose(e);
	let _ = Math.floor(f.metal[g] / 10), v = Math.max(1, DICE.two(d) - Math.floor(m / 2) + Math.floor(f.carbon[g] / 10));
	_spread$1(e), f.body[g] = p, f.bulk[g] = v, f.richness[g] = Math.max(MIN_RICHNESS, Math.min(MAX_RICHNESS, DICE.two(d) - 7 + v + _ - Math.ceil(f.carbon[g] / 10))), _freeze(e), f.count++;
}
function isIcy({ belts: e, belt: d }) {
	return e.ice[d] > Math.max(e.metal[d], e.stone[d], e.carbon[d]);
}
const BELTS = {
	SNOW_KELVIN,
	create: create$5,
	add: add$1,
	isIcy
};
var MILLION_YEARS$1 = 1e3, FORMING_AGE = .002, PROTOSTAR_STRETCH = 2, PRIMORDIAL_STRETCH = 1, CHUNK_STRETCH = 2, NEIGHBOR_STRETCH = 3;
function isYoung({ protostar: e, primordial: d }) {
	return e || d;
}
function isForming({ age: e, protostar: d }) {
	return d && e < FORMING_AGE;
}
function stretch({ protostar: e, primordial: d }) {
	return e ? PROTOSTAR_STRETCH : d ? PRIMORDIAL_STRETCH : 0;
}
function largest(e) {
	return isYoung(e) ? Math.floor(e.age * MILLION_YEARS$1) : Infinity;
}
function grow({ sun: e, kind: d, size: f }) {
	let p = {
		kind: d,
		size: f,
		chunks: 0
	};
	if (d === PLANET.BELT) return p;
	if (isForming(e)) return d !== PLANET.JOVIAN || f === PLANET.SMALL_JOVIAN ? {
		kind: PLANET.BELT,
		size: PLANET.NO_SIZE,
		chunks: 0
	} : f === PLANET.LARGE_JOVIAN ? p : {
		...p,
		size: PLANET.SMALL_JOVIAN
	};
	let m = largest(e);
	return d === PLANET.JOVIAN || f <= m ? p : {
		kind: PLANET.kindOf(m),
		size: m,
		chunks: f - m
	};
}
function chunkSize({ sun: e, die: d }) {
	return largest(e) - (e.protostar ? d - 1 : d);
}
const YOUTH = {
	FORMING_AGE,
	CHUNK_STRETCH,
	NEIGHBOR_STRETCH,
	isYoung,
	isForming,
	stretch,
	largest,
	grow,
	chunkSize
};
var PARCHING = 353.15, DRYING = 303.15, BOILING_AWAY = 1e3, MAGMA$1 = 1500, FREEZING = Float64Array.of(273.15, 273.15, 195.4, 90.7, 273.15, 273.15), BOILING$1 = Float64Array.of(373.15, 373.15, 239.8, 111.7, 373.15, 373.15), BOILING_SHIFT = Float64Array.of(2045e-7, 2045e-7, 3561e-7, .001015, 2045e-7, 2045e-7), CRITICAL = Float64Array.of(647.1, 647.1, 405.4, 190.6, 647.1, 647.1), BLANKET = {
	base: 1.47,
	pressure: .26,
	gravity: -.12
}, SLOWEST_DAY = 2500, SHORT_YEAR = .1, LONG_YEAR = 2, DEGREE = Math.PI / 180;
function _remaining({ liquid: e, warmth: d }) {
	return e >= MAKEUP.FULL ? e : Math.max(0, e - (d > PARCHING ? 6 : d > DRYING ? 2 : 0));
}
function _water({ rng: e, liquid: d }) {
	return d > MAKEUP.FULL ? d === MAKEUP.DEEP ? 1 : 0 : e.uniform({
		min: Math.max(0, d / 10 - .05),
		max: Math.min(1, d / 10 + .05)
	});
}
function _albedo({ rng: e, crust: d, liquid: f, atmosphere: { air: p, thickness: m } }) {
	let g = DICE.two(e), _ = DICE.two(e), v = d === MAKEUP.GAS ? .05 * g + .05 : d === MAKEUP.ICE ? (g - 3) * .05 + .2 : (g - 2) * .02 + .04;
	return p <= ATMOSPHERE.TRACE || m === ATMOSPHERE.VERY_THIN ? v += (_ - 3) * .01 : m === ATMOSPHERE.VERY_DENSE ? v += _ * .03 : v += p === ATMOSPHERE.BREATHABLE ? _ * .01 : (_ - 2) * .05, f >= 6 ? v += (DICE.two(e) - 4) * .03 : f >= 2 && (v += (DICE.two(e) - 2) * .02), Math.max(.02, Math.min(.98, v));
}
function _greenhouse({ rng: e, kind: d, atmosphere: { air: f, thickness: p, pressure: m } }) {
	if (d === PLANET.JOVIAN) return e.uniform({
		min: 1.5,
		max: 2
	});
	let g = Math.sqrt(m) / 2;
	if (f < ATMOSPHERE.TRACE) return g;
	if (f === ATMOSPHERE.EXOTIC || p === ATMOSPHERE.UNUSUAL) return g * Math.max(DICE.one(e) - 1, .5);
	if (f <= ATMOSPHERE.BREATHABLE) return g + DICE.roll({
		rng: e,
		count: 3,
		sides: 6
	}) * .01;
	let _ = DICE.one(e);
	return g * (_ <= 5 ? _ : DICE.roll({
		rng: e,
		count: 3,
		sides: 6
	}));
}
function form({ rng: e, sun: d, axis: f, type: p, kind: m, size: h, material: g, diameter: _, mass: v, home: y, envelope: b, chlorinated: x }) {
	let S = {
		luminosity: d.luminosity,
		axis: f
	}, C = ORBIT.kelvin(S), w = MAKEUP.roll({
		rng: e,
		type: p,
		size: h,
		zone: ORBIT.zone(S),
		spectral: d.spectral,
		home: y,
		chlorinated: x
	}), E = _remaining({
		liquid: w.liquid,
		warmth: C
	}), D = {
		rng: e,
		code: YOUTH.isYoung(d) && m !== PLANET.JOVIAN ? ATMOSPHERE.youthCode({
			rng: e,
			size: h,
			protostar: d.protostar
		}) : w.code,
		type: p,
		size: h,
		gravity: PLANET.gravity({
			mass: v,
			diameter: _
		}),
		liquid: E,
		warmth: C,
		age: d.age,
		irradiated: d.irradiated
	}, k = ATMOSPHERE.roll(D), j = g === PLANET.CARBON && k.air === ATMOSPHERE.BREATHABLE, N = b ?? (j ? ATMOSPHERE.roll({
		...D,
		code: ATMOSPHERE.CODES.EXOTIC
	}) : k);
	return {
		...N,
		chemistry: w.chemistry,
		liquid: E,
		water: _water({
			rng: e,
			liquid: E
		}),
		albedo: _albedo({
			rng: e,
			crust: w.crust,
			liquid: E,
			atmosphere: N
		}),
		greenhouse: _greenhouse({
			rng: e,
			kind: m,
			atmosphere: N
		})
	};
}
function _fourth(e) {
	let d = e * e;
	return d * d;
}
function _seasons({ tilt: e, years: d }) {
	let f = Math.sin(Math.min(e, 180 - e) * DEGREE);
	return d < SHORT_YEAR ? f / 2 : Math.min(1, d > LONG_YEAR ? f + Math.min(.25, d / 100) : f);
}
function swing(e) {
	let { day: d, facesStar: f, liquid: p, pressure: m } = e, h = f || d >= SLOWEST_DAY ? 1 : Math.sqrt(d) / 50, g = (MAKEUP.FULL - Math.min(MAKEUP.FULL, p)) / 20;
	return Math.min(.99, Math.min(1, _seasons(e) + h + g) / (1 + m));
}
function blanket({ air: e, pressure: d, gravity: f }) {
	return e === ATMOSPHERE.GAS ? Math.max(1, BLANKET.base * d ** BLANKET.pressure * f ** BLANKET.gravity) : 1;
}
function warm(e) {
	let { luminosity: d, axis: f, eccentricity: p, heat: m, albedo: h, greenhouse: g, molten: _ } = e, v = d * (1 - h) * (1 + g), y = _fourth(m), b = (e, d) => {
		let f = Math.sqrt(Math.sqrt(_fourth(ORBIT.kelvin({
			luminosity: v * e,
			axis: d
		})) + y));
		return _ ? Math.max(MAGMA$1, f) : f;
	}, x = swing(e);
	return {
		kelvin: b(1, f),
		hottest: b(1 + x, f * (1 - p)),
		coldest: b(1 - x, f * (1 + p))
	};
}
function boiling({ chemistry: e, pressure: d }) {
	let f = 1 / BOILING$1[e] - BOILING_SHIFT[e] * Math.log(d), p = f > 0 ? 1 / f : Infinity;
	return Math.max(FREEZING[e], Math.min(CRITICAL[e], p));
}
function seas({ chemistry: e, liquid: d, water: f, pressure: p, kelvin: m }) {
	if (d > MAKEUP.DEEP) return {
		chemistry: e,
		liquid: d,
		water: f
	};
	let h = [e, ...e === MAKEUP.METHANE ? [MAKEUP.AMMONIA, MAKEUP.WATER] : e === MAKEUP.AMMONIA ? [MAKEUP.WATER] : []].find((e) => m <= boiling({
		chemistry: e,
		pressure: p
	}));
	return h === void 0 ? {
		chemistry: e,
		liquid: 0,
		water: 0
	} : {
		chemistry: h,
		liquid: d,
		water: f
	};
}
const CLIMATE = {
	BOILING_AWAY,
	FREEZING,
	BOILING: BOILING$1,
	boiling,
	seas,
	form,
	swing,
	blanket,
	warm
};
var NAMES = [
	"hydrogen",
	"helium",
	"methane",
	"ammonia",
	"water vapor",
	"neon",
	"nitrogen",
	"carbon monoxide",
	"oxygen",
	"hydrogen sulfide",
	"hydrogen chloride",
	"argon",
	"carbon dioxide",
	"silicon monoxide",
	"sulfur dioxide",
	"chlorine",
	"hydrogen cyanide",
	"hydrogen fluoride",
	"sulfuric acid",
	"ethane",
	"sodium vapor"
], FORMULAS = [
	"H₂",
	"He",
	"CH₄",
	"NH₃",
	"H₂O",
	"Ne",
	"N₂",
	"CO",
	"O₂",
	"H₂S",
	"HCl",
	"Ar",
	"CO₂",
	"SiO",
	"SO₂",
	"Cl₂",
	"HCN",
	"HF",
	"H₂SO₄",
	"C₂H₆",
	"Na"
], HYDROGEN = 0, HELIUM = 1, METHANE = 2, AMMONIA = 3, STEAM = 4, NEON = 5, NITROGEN = 6, MONOXIDE = 7, OXYGEN = 8, SULFIDE = 9, CHLORIDE = 10, ARGON = 11, DIOXIDE = 12, SILICON = 13, SULFUR = 14, CHLORINE = 15, CYANIDE = 16, FLUORIDE = 17, ACID = 18, ETHANE = 19, SODIUM = 20, COUNT = NAMES.length, MOLAR = Float64Array.of(2, 4, 16, 17, 18, 20, 28, 28, 32, 34, 36.5, 40, 44, 44, 64, 71, 27, 20, 98, 30, 23), BOILS = Float64Array.of(20.3, 4.2, 111.7, 239.8, 373.2, 27.1, 77.4, 81.6, 90.2, 212.9, 188.1, 87.3, 194.7, 2150, 263.1, 239.1, 298.8, 292.7, 624, 184.6, 1156), STEEPNESS = Float64Array.of(10.5, 10.5, 10.5, 11.7, 13, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 10.5, 11.2, 10.5, 10.5, 10.5, 16.3, 10.5, 10.5), EARTH_ESCAPE = 11.19, THERMAL_SPEED = .158, UPPER_AIR = 2, HOLDING_RATIO = 6, HOLDING_SHARPNESS = 3, HUMIDITY = .6, WETTEST = .9, YOUNG_AGE = .1, SWELTERING$1 = 350, MAGMA = 1e3, CHILLY = 200, MODEST_LIFE = 2, OXYGEN_BAR = {
	min: .1,
	max: .3,
	low: .07,
	high: .5
}, MOST_OXYGEN = .35, MOST_TOXIC_BAR = .005, SAFE_SHARE = .5, TOXIC_BAR = new Float64Array(COUNT).fill(Infinity);
TOXIC_BAR[AMMONIA] = 3e-4, TOXIC_BAR[MONOXIDE] = .0012, TOXIC_BAR[SULFIDE] = 1e-4, TOXIC_BAR[CHLORIDE] = 5e-5, TOXIC_BAR[DIOXIDE] = .04, TOXIC_BAR[SULFUR] = 1e-4, TOXIC_BAR[CHLORINE] = 1e-5, TOXIC_BAR[CYANIDE] = 5e-5, TOXIC_BAR[FLUORIDE] = 3e-5, TOXIC_BAR[ACID] = 37e-7;
var FLAMMABLE_SHARE = new Float64Array(COUNT).fill(Infinity);
FLAMMABLE_SHARE[HYDROGEN] = .04, FLAMMABLE_SHARE[METHANE] = .05, FLAMMABLE_SHARE[AMMONIA] = .15, FLAMMABLE_SHARE[MONOXIDE] = .125, FLAMMABLE_SHARE[SULFIDE] = .04, FLAMMABLE_SHARE[CYANIDE] = .056, FLAMMABLE_SHARE[ETHANE] = .03;
var BURNING_OXYGEN = .05, CARBON_DIOXIDE_LEFT = .3, ETHANE_PER_METHANE = .1, TELLURIC$1 = PLANET.type("telluric"), SEA_GAS = new Map([[MAKEUP.AMMONIA, AMMONIA], [MAKEUP.METHANE, METHANE]]);
function _escapeSpeed({ mass: e, diameter: d }) {
	return EARTH_ESCAPE * Math.sqrt(e / (d / PLANET.EARTH_KM));
}
function _held({ gas: e, warmth: d, ...f }) {
	let p = _escapeSpeed(f) / (THERMAL_SPEED * Math.sqrt(UPPER_AIR * d / MOLAR[e]));
	return 1 / (1 + Math.exp((HOLDING_RATIO - p) * HOLDING_SHARPNESS));
}
function _vapour({ gas: e, kelvin: d }) {
	return Math.exp(STEEPNESS[e] * (1 - BOILS[e] / d));
}
function _limited({ weights: e, limits: d }) {
	let f = new Float64Array(COUNT), p = new Uint8Array(COUNT), m = 1;
	for (let h = 0; h < COUNT; h++) {
		let h = e.reduce((e, d, f) => e + (p[f] ? 0 : d), 0);
		if (h === 0) break;
		let g = !1;
		for (let _ = 0; _ < COUNT; _++) p[_] || (f[_] = e[_] / h * m, f[_] > d[_] && (g = !0));
		if (!g) break;
		for (let e = 0; e < COUNT; e++) p[e] || f[e] <= d[e] || (f[e] = d[e], p[e] = 1, m -= d[e]);
	}
	let h = f.reduce((e, d) => e + d, 0);
	return f.map((e) => e / h);
}
function _envelope({ air: e, thickness: d, warmth: f }, p) {
	let m = new Float64Array(COUNT), h = e === ATMOSPHERE.GAS && d === ATMOSPHERE.HELIUM;
	return m[HYDROGEN] = h ? p(.15) : 1, m[HELIUM] = h ? 1 : p(.14), m[METHANE] = f < SWELTERING$1 * 2 ? p(.006) : 0, m[MONOXIDE] = f < SWELTERING$1 * 2 ? 0 : p(.004), m[STEAM] = f < SWELTERING$1 ? 0 : p(.003), m[AMMONIA] = f < SWELTERING$1 ? p(5e-4) : 0, m[NEON] = p(2e-4), m;
}
function _outgassed(e, d) {
	let { air: f, type: p, material: m, pressure: h, greenhouse: g, chemistry: _, liquid: v, water: y, kelvin: b, life: x, age: S } = e, C = new Float64Array(COUNT), w = f === ATMOSPHERE.CORROSIVE || f === ATMOSPHERE.INSIDIOUS, E = g / (Math.sqrt(h) / 2), D = _ === MAKEUP.WATER && v <= MAKEUP.DEEP ? 1 - .8 * y : 1, k = p === TELLURIC$1 || w && b > SWELTERING$1;
	return C[NITROGEN] = d(k ? .04 : 1), C[DIOXIDE] = d(k ? 1 : f === ATMOSPHERE.TRACE ? 4 : .25 * E * E * D), C[ARGON] = d(k ? .001 : .015), C[OXYGEN] = d(.002), C[NEON] = d(5e-4), C[HYDROGEN] = d(S < YOUNG_AGE ? 2 : .05), C[HELIUM] = d(S < YOUNG_AGE ? .3 : .02), C[MONOXIDE] = d(b < 150 || b > MAGMA ? .02 : .002), C[METHANE] = b < MAGMA ? d(b < CHILLY || x >= MODEST_LIFE ? .03 : 5e-4) : 0, C[AMMONIA] = b < SWELTERING$1 && w ? d(.1) : 0, C[SULFUR] = d(w ? .03 : .001), C[CHLORIDE] = d(w ? .01 : 1e-4), _ === MAKEUP.SULFUR && (C[SULFUR] += d(.08), C[SULFIDE] += d(.05)), _ === MAKEUP.CHLORINE && (C[CHLORINE] += d(.12), C[CHLORIDE] += d(.04)), m === PLANET.CARBON && (C[DIOXIDE] *= CARBON_DIOXIDE_LEFT, C[METHANE] += b < MAGMA ? d(.3) : 0, C[MONOXIDE] += d(.1)), v === MAKEUP.MOLTEN && (C[STEAM] = d(f === ATMOSPHERE.TRACE ? .02 : .5), C[SULFUR] += d(.2), C[SILICON] = d(.3)), C;
}
function _addRare({ world: e, weights: d, vary: f }) {
	let { air: p, type: m, material: h, liquid: g, kelvin: _ } = e, v = p === ATMOSPHERE.INSIDIOUS, y = m === TELLURIC$1 || v || p === ATMOSPHERE.CORROSIVE;
	d[CYANIDE] = f(h === PLANET.CARBON ? .01 : v ? .002 : 0) * Number(_ < MAGMA), d[FLUORIDE] = f(v ? .004 : 0), d[ACID] = f(y && _ > SWELTERING$1 && _ < MAGMA ? 5e-6 : 0), d[ETHANE] = d[METHANE] * f(ETHANE_PER_METHANE) * Number(_ < CHILLY), d[SODIUM] = f(g === MAKEUP.MOLTEN ? .8 : 0);
}
function _sea({ chemistry: e, liquid: d, water: f, oddity: p, pressure: m, kelvin: h }) {
	let g = SEA_GAS.get(e) ?? STEAM;
	return p === ATMOSPHERE.STEAM ? {
		gas: STEAM,
		share: .7
	} : f === 0 || d > MAKEUP.DEEP ? {
		gas: g,
		share: 0
	} : {
		gas: g,
		share: Math.min(WETTEST, HUMIDITY * Math.sqrt(f) * _vapour({
			gas: g,
			kelvin: h
		}) / m)
	};
}
function _oxygen({ hazards: e, pressure: d }, f) {
	let p = e & ATMOSPHERE.LOW_OXYGEN ? OXYGEN_BAR.low : e & ATMOSPHERE.HIGH_OXYGEN ? OXYGEN_BAR.high : OXYGEN_BAR.min + (OXYGEN_BAR.max - OXYGEN_BAR.min) * f();
	return Math.min(MOST_OXYGEN, p / d);
}
function _tolerated({ gas: e, hazards: d }) {
	return e === MONOXIDE && d & ATMOSPHERE.GAS_MIX || e === SULFUR && d & ATMOSPHERE.SULPHUR ? MOST_TOXIC_BAR : Math.min(MOST_TOXIC_BAR, TOXIC_BAR[e] * SAFE_SHARE);
}
function _recipe(e) {
	let { air: d, diameter: f, mass: p, hazards: m, warmth: h } = e, g = RANDOM.create(PLANET.seedOf({
		mass: p,
		diameter: f
	})), _ = (e) => e * Math.exp(g.uniform({
		min: -.7,
		max: .7
	}));
	if (d === ATMOSPHERE.GAS) return {
		weights: _envelope(e, _),
		oxygen: 0
	};
	let v = _outgassed(e, _), y = d === ATMOSPHERE.BREATHABLE ? _oxygen(e, g.random) : 0;
	m & ATMOSPHERE.GAS_MIX && (v[MONOXIDE] += _(.01)), m & ATMOSPHERE.SULPHUR && (v[SULFUR] += _(.02)), d !== ATMOSPHERE.BREATHABLE && _addRare({
		world: e,
		weights: v,
		vary: _
	});
	for (let e = 0; e < COUNT; e++) v[e] *= _held({
		gas: e,
		warmth: h,
		diameter: f,
		mass: p
	});
	return {
		weights: v,
		oxygen: y
	};
}
function partials(e) {
	let { weights: d, oxygen: f } = _recipe(e), p = d.reduce((e, d) => e + d, 0), m = d.map((d) => d / p * (1 - f) * e.pressure);
	return m[OXYGEN] += f * e.pressure, m;
}
function unfrozen({ bars: e, kelvin: d }) {
	return e.reduce((e, f, p) => e + Math.min(f, _vapour({
		gas: p,
		kelvin: d
	})), 0);
}
function mix(e) {
	let { air: d, hazards: f, pressure: p, kelvin: m } = e;
	if (d === ATMOSPHERE.VACUUM) return new Float64Array(COUNT);
	let { weights: h, oxygen: g } = _recipe(e), _ = new Float64Array(COUNT).fill(1);
	if (d === ATMOSPHERE.GAS) return _limited({
		weights: h,
		limits: _
	});
	let v = _sea(e), y = d === ATMOSPHERE.BREATHABLE;
	for (let e = 0; e < COUNT; e++) _[e] = Math.min(1, _vapour({
		gas: e,
		kelvin: m
	}) / p);
	if (y) {
		for (let e of [
			AMMONIA,
			DIOXIDE,
			MONOXIDE,
			SULFUR,
			SULFIDE,
			CHLORIDE,
			CHLORINE
		]) _[e] = Math.min(_[e], _tolerated({
			gas: e,
			hazards: f
		}) / p);
		for (let e of [
			HYDROGEN,
			METHANE,
			OXYGEN
		]) h[e] = 0;
	}
	h[v.gas] = v.share > 0 ? 0 : h[v.gas];
	let b = _limited({
		weights: h,
		limits: _
	}), x = y && v.gas !== STEAM ? _tolerated({
		gas: v.gas,
		hazards: f
	}) / p : WETTEST - g, S = Math.min(v.share, x), C = b.map((e) => e * (1 - g - S));
	return C[OXYGEN] += g, C[v.gas] += S, C;
}
function dangers({ shares: e, air: d, pressure: f }) {
	if (d <= ATMOSPHERE.TRACE || d === ATMOSPHERE.GAS) return {
		toxic: [],
		flammable: []
	};
	let p = ranked(e), m = e[OXYGEN] >= BURNING_OXYGEN;
	return {
		toxic: p.filter((d) => e[d] * f >= TOXIC_BAR[d]),
		flammable: p.filter((d) => m && e[d] >= FLAMMABLE_SHARE[d])
	};
}
function hazardsIn({ hazards: e, toxic: d, flammable: f }) {
	return (e & ATMOSPHERE.SULPHUR ? d.filter((e) => e !== SULFUR && e !== SULFIDE) : d).length + f.length > 0 ? e | ATMOSPHERE.GAS_MIX : e;
}
function ranked(e) {
	return Array.from(e, (e, d) => d).filter((d) => e[d] > 0).sort((d, f) => e[f] - e[d]);
}
const GASES = {
	MOLAR,
	BOILS,
	STEEPNESS,
	NAMES,
	FORMULAS,
	OXYGEN,
	partials,
	unfrozen,
	mix,
	ranked,
	dangers,
	hazardsIn
};
var ROCKBALL = PLANET.type("rockball"), SNOWBALL$1 = PLANET.type("snowball"), HEBEAN = PLANET.type("hebean"), GEO_TIDAL$1 = PLANET.type("geo-tidal"), GEO_CYCLIC = PLANET.type("geo-cyclic"), MOLTEN = Int8Array.of(-1, PLANET.type("proto-dwarf"), PLANET.type("proto-terrestrial"), PLANET.type("proto-helian")), MELTING_HEAT = 1e3, KNEADING_HEAT = 5, ACTIVE_HEAT = 20, DEAD_HEAT = 1, JUPITER = {
	kelvin: 100,
	mass: 318,
	age: 4.5
}, MILLION_YEARS = 1e3, SMALLEST_MOLTEN = 2, FASTEST_CRUST = 2;
function heat$1({ size: e, age: d, density: f, moonSizes: p, isMoon: m }) {
	let h = e - d + (m ? 1 : 0) + (f > 1 ? 2 : f < .5 ? -1 : 0) + p;
	return h < 1 ? 0 : Math.floor(h) ** 2;
}
function giantKelvin({ mass: e, age: d }) {
	return JUPITER.kelvin * (e / JUPITER.mass) ** .4 * (d / JUPITER.age) ** -.32;
}
function melts({ kind: e, stress: d }) {
	return e === PLANET.DWARF && d > MELTING_HEAT;
}
function _settle$2({ rng: e, type: d, kind: f, zone: p, tidal: m, heat: h }) {
	let g = h + m;
	if (melts({
		kind: f,
		stress: g
	})) return PLANET.MELTBALL;
	let _ = d === ROCKBALL || d === GEO_CYCLIC, v = d === HEBEAN || d === GEO_TIDAL$1;
	return _ && m > KNEADING_HEAT ? e.random() < 1 / 3 ? GEO_TIDAL$1 : HEBEAN : d === ROCKBALL && g > ACTIVE_HEAT ? GEO_CYCLIC : (v || d === GEO_CYCLIC) && g < DEAD_HEAT ? p === ORBIT.OUTER && e.random() >= .5 ? SNOWBALL$1 : ROCKBALL : v && m < DEAD_HEAT ? GEO_CYCLIC : d;
}
function crusted({ size: e, age: d }) {
	return e < SMALLEST_MOLTEN ? Infinity : d * MILLION_YEARS / ((e - SMALLEST_MOLTEN) ** 2 + FASTEST_CRUST);
}
function _molten({ type: e, kind: d, size: f, age: p }) {
	return crusted({
		size: f,
		age: p
	}) >= 1 || e === PLANET.MELTBALL || d === PLANET.JOVIAN ? e : MOLTEN[d];
}
function mature({ sun: e, size: d, ...f }) {
	let p = _settle$2(f);
	return YOUTH.isYoung(e) ? _molten({
		type: p,
		kind: f.kind,
		size: d,
		age: e.age
	}) : p;
}
const GEOLOGY = {
	heat: heat$1,
	giantKelvin,
	melts,
	crusted,
	mature
};
var HEAT_SCALE = 10.83, LOCKED_ROLL = 12, RESONANT_ROLL = 11, SLOWED = Float64Array.of(1.5, 2, 3, 5), FIRST_SLOWED_ROLL = 5, HOURS_PER_DAY$1 = 24, METERS_PER_KM = 1e3, LONG_DAY = 40, THICK_BAR = 2.5, FREE = 0, RESONANT = 1, STAR$4 = 2, PLANET_LOCK = 3, MOON$4 = 4;
function grip({ size: e, eccentricity: d, tilt: f, pressure: p, age: m }) {
	let h = Math.ceil(e / 3);
	return d > .1 && (h -= Math.floor(d * 10)), f > 30 && (h -= 2), f >= 60 && f <= 120 && (h -= 4), f >= 80 && f <= 100 && (h -= 4), p > THICK_BAR && (h -= 2), h + (m < 1 ? -2 : m < 10 ? 2 : 4);
}
function starPull({ axis: e, hostMass: d, moonSizes: f }) {
	let p = ORBIT.numberOf(e);
	return (p < 1 ? 4 + Math.floor(10 * (1 - p)) : p < 2 ? 4 : p < 3 ? 1 : -Math.floor(p * 2)) + (d < .5 ? -2 : d < 1 ? -1 : d < 5 ? 1 : 2) - f - 4;
}
function moonPull({ size: e, diameters: d, siblings: f }) {
	let p = d < 5 ? 5 + Math.ceil((5 - d) * 5) : d < 10 ? 4 : d < 20 ? 2 : d < 40 ? 1 : d > 60 ? -6 : 0;
	return e - 10 + p - 2 * f;
}
function planetPull({ diameters: e, tilt: d, mass: f }) {
	return 6 - (e > 20 ? Math.floor(e / 20) : 0) - (d > 90 ? 2 : 0) + (f <= 10 ? 2 : f < 100 ? 4 : f < 1e3 ? 6 : 8);
}
function rollDay({ rng: e, step: d, extra: f }) {
	let p = (DICE.two(e) - 2) * d + 2 + DICE.one(e) + f, m = p;
	for (; p > LONG_DAY && DICE.one(e) >= 5;) p = (DICE.two(e) - 2) * d + DICE.one(e), m += p;
	return m * e.uniform({
		min: .95,
		max: 1.05
	});
}
function chance(e) {
	return DICE.odds(LOCKED_ROLL - e);
}
function settle$1({ rng: e, modifier: d, period: f, lock: p, day: m, tilt: g, mutual: _ = !1 }) {
	let v = DICE.two(e) + d;
	!_ && v >= LOCKED_ROLL && DICE.two(e) === LOCKED_ROLL && (v = DICE.two(e));
	let y = g > 3 ? DICE.two(e) / 10 : g;
	return _ ? {
		day: f,
		tilt: y,
		lock: p,
		pull: LOCKED_ROLL
	} : v >= LOCKED_ROLL ? {
		day: f,
		tilt: y,
		lock: p,
		pull: d
	} : v === RESONANT_ROLL ? {
		day: f * 2 / 3,
		tilt: y,
		lock: RESONANT,
		pull: d
	} : v === 10 ? {
		day: DICE.one(e) * 10 * HOURS_PER_DAY$1,
		tilt: g < 90 ? 180 - g : g,
		lock: FREE,
		pull: d
	} : v === 9 ? {
		day: DICE.one(e) * 5 * HOURS_PER_DAY$1,
		tilt: g,
		lock: FREE,
		pull: d
	} : {
		day: v >= FIRST_SLOWED_ROLL ? m * SLOWED[v - FIRST_SLOWED_ROLL] : m,
		tilt: g,
		lock: FREE,
		pull: d
	};
}
function surge({ mass: e, diameter: d, raiserMass: f, distance: p }) {
	let m = d / 2;
	return f / e * m * (m / p) ** 3 * METERS_PER_KM;
}
function heat({ planet: e, moon: d, distance: f, days: p, eccentricity: m }) {
	let h = f / 1e6, g = h * h;
	return HEAT_SCALE * e.mass ** 2 * (d.diameter / PLANET.EARTH_KM) ** 2 * m ** 2 / (g * g * h * p * PLANET.densityOf(d));
}
const TIDES = {
	FREE,
	RESONANT,
	STAR: STAR$4,
	PLANET: PLANET_LOCK,
	MOON: MOON$4,
	grip,
	starPull,
	moonPull,
	planetPull,
	rollDay,
	chance,
	settle: settle$1,
	surge,
	heat
};
var WHOLE = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }), ROMAN_VALUES = Uint8Array.of(50, 40, 10, 9, 5, 4, 1), ROMAN_DIGITS = [
	"L",
	"XL",
	"X",
	"IX",
	"V",
	"IV",
	"I"
];
function capitalize(e) {
	return e.charAt(0).toUpperCase() + e.slice(1);
}
function round(e) {
	return String(Math.round(e));
}
function percent(e) {
	return `${Math.round(e * 100)}%`;
}
function figure(e) {
	return Math.abs(e) >= 1e3 ? WHOLE.format(e) : String(Number(e.toPrecision(3)));
}
function count$1({ count: e, one: d, many: f }) {
	return `${e} ${e === 1 ? d : f}`;
}
function signed(e) {
	return e < 0 ? `− ${figure(-e)}` : `+ ${figure(e)}`;
}
function roman(e) {
	let d = e, f = "";
	for (let e = 0; e < ROMAN_VALUES.length; e++) for (; d >= ROMAN_VALUES[e]; d -= ROMAN_VALUES[e]) f += ROMAN_DIGITS[e];
	return f;
}
const TEXT = {
	capitalize,
	round,
	percent,
	figure,
	count: count$1,
	signed,
	roman
};
var DAYS_PER_YEAR = 365.25, HOURS_PER_DAY = 24, FREEZING_KELVIN = 273.15, LONGEST_IN_HOURS = 72, MILLION_PER_BILLION = 1e3, unit = (e) => (d) => `${TEXT.figure(d)} ${e}`;
function celsius(e) {
	return `${TEXT.figure(Math.round(e - FREEZING_KELVIN)).replace("-", "−")} °C`;
}
function years(e) {
	return e < 1 ? `${TEXT.figure(e * DAYS_PER_YEAR)} days` : `${TEXT.figure(e)} years`;
}
function age(e) {
	return e < 1 ? `${TEXT.figure(e * MILLION_PER_BILLION)} million years` : `${TEXT.figure(e)} billion years`;
}
function hours(e) {
	return e < LONGEST_IN_HOURS ? `${TEXT.figure(e)} hours` : years(e / HOURS_PER_DAY / DAYS_PER_YEAR);
}
const UNITS = {
	DAYS_PER_YEAR,
	HOURS_PER_DAY,
	hours,
	bar: unit("bar"),
	au: unit("AU"),
	km: unit("km"),
	kelvin: unit("K"),
	celsius,
	warming: (e) => `${TEXT.signed(Math.round(e))} °C`,
	meters: unit("m"),
	earths: unit("Earths"),
	suns: unit("Suns"),
	age,
	degrees: (e) => `${TEXT.figure(e)}°`,
	years
};
var STAR$3 = 0, PLANET$1 = 1, MOON$3 = 2, NONE$5 = -1;
function facing({ bodies: e, moons: d, body: f, firstMoon: p, endMoon: m }) {
	if (e.lock[f] !== TIDES.MOON) return NONE$5;
	let h = e.day[f] / UNITS.HOURS_PER_DAY, g = (e) => Math.abs(d.days[e] - h), _ = p;
	for (let e = p + 1; e < m; e++) g(e) < g(_) && (_ = e);
	return _;
}
function each(e, d) {
	let { bodies: f, moons: p, body: m, moon: h, firstMoon: g, endMoon: _, axis: v, hostMass: y } = e, b = h !== NONE$5, x = b ? p : f, S = b ? h : m, C = x.lock[S], w = {
		mass: x.mass[S],
		diameter: x.diameter[S]
	}, E = (e) => TIDES.surge({
		...w,
		...e
	});
	if (y > 0 && C !== TIDES.STAR) {
		let e = v * (1 - f.eccentricity[m]) * ORBIT.AU_KM;
		d({
			source: STAR$3,
			row: f.center[m],
			meters: E({
				raiserMass: y * ORBIT.EARTHS_PER_SUN,
				distance: e
			})
		});
	}
	if (b && C !== TIDES.PLANET) {
		let e = p.distance[h] * (1 - p.eccentricity[h]);
		d({
			source: PLANET$1,
			row: m,
			meters: E({
				raiserMass: f.mass[m],
				distance: e
			})
		});
	}
	let D = b ? h : facing(e);
	for (let e = g; e < _; e++) {
		if (e === D) continue;
		let f = b ? Math.abs(p.distance[e] - p.distance[h]) : p.distance[e] * (1 - p.eccentricity[e]);
		d({
			source: MOON$3,
			row: e,
			meters: E({
				raiserMass: p.mass[e],
				distance: f
			})
		});
	}
}
function total(e) {
	let d = 0;
	return each(e, ({ meters: e }) => {
		d += e;
	}), d;
}
const SURGES = {
	NONE: NONE$5,
	STAR: STAR$3,
	PLANET: PLANET$1,
	MOON: MOON$3,
	facing,
	each,
	total
};
var ACHERONIAN = PLANET.type("acheronian"), JANI_LITHIC = PLANET.type("jani-lithic"), VESPERIAN = PLANET.type("vesperian"), PROTO_TERRESTRIAL = PLANET.type("proto-terrestrial"), TELLURIC = PLANET.type("telluric"), ARID = PLANET.type("arid"), DRIED = new Map([
	[PLANET.type("oceanic"), ARID],
	[PLANET.type("tectonic"), ARID],
	[PLANET.type("snowball"), PLANET.type("rockball")],
	[PLANET.type("panthalassic"), PLANET.type("helian")]
]), HOTTEST_TIDE = 1500, WARMEST_FROST = 200, COLLAPSE_SHARE = .1, SETTLED_SHARE = .99, DAY_STEP$1 = 4, JOVIAN_DAY_STEP = 2, NO_TWIN = -1, CHLORINE_CHANCE = .1;
function create$4(e) {
	return {
		material: new Uint8Array(e),
		tilt: new Float32Array(e),
		day: new Float32Array(e),
		lock: new Uint8Array(e),
		pull: new Int8Array(e),
		air: new Uint8Array(e),
		thickness: new Uint8Array(e),
		oddity: new Uint8Array(e),
		hazards: new Uint8Array(e),
		pressure: new Float32Array(e),
		chemistry: new Uint8Array(e),
		liquid: new Uint8Array(e),
		water: new Float32Array(e),
		albedo: new Float32Array(e),
		greenhouse: new Float32Array(e),
		heat: new Float32Array(e),
		surge: new Float32Array(e),
		kelvin: new Float32Array(e),
		hottest: new Float32Array(e),
		coldest: new Float32Array(e),
		life: new Uint8Array(e),
		luck: new Uint8Array(e),
		ecology: new Uint8Array(e)
	};
}
function sunlight({ stars: e, regions: d, region: f }) {
	let p = d.host[f], m = e.luminosityClass[p];
	return {
		luminosity: d.luminosity[f],
		mass: d.mass[f],
		age: e.age[p],
		spectral: e.spectral[p],
		protostar: STAR$2.isProtostar({
			stars: e,
			star: p
		}),
		primordial: STAR$2.isPrimordial({
			stars: e,
			star: p
		}),
		irradiated: m === SPECTRUM.PULSAR || m === SPECTRUM.MAGNETAR
	};
}
function write({ worlds: e, row: d, climate: f, spin: p, heat: m }) {
	e.tilt[d] = p.tilt, e.day[d] = p.day, e.lock[d] = p.lock, e.pull[d] = p.pull, e.air[d] = f.air, e.thickness[d] = f.thickness, e.oddity[d] = f.oddity, e.hazards[d] = f.hazards, e.pressure[d] = f.pressure, e.chemistry[d] = f.chemistry, e.liquid[d] = f.liquid, e.water[d] = f.water, e.albedo[d] = f.albedo, e.greenhouse[d] = f.greenhouse, e.heat[d] = m;
}
function _freezeOut({ worlds: e, row: d, sun: f, place: p, warmth: m }) {
	let h = e.air[d], g = {
		place: p,
		warmth: m
	};
	if (h === ATMOSPHERE.VACUUM || h === ATMOSPHERE.GAS || m.kelvin > WARMEST_FROST) return g;
	let { pressure: _, greenhouse: v } = p, y = GASES.partials({
		air: h,
		pressure: _,
		greenhouse: v,
		age: f.age,
		warmth: ORBIT.kelvin(p),
		kelvin: m.kelvin,
		life: BIOSPHERE.STERILE,
		type: e.type[d],
		material: e.material[d],
		diameter: e.diameter[d],
		mass: e.mass[d],
		thickness: e.thickness[d],
		oddity: e.oddity[d],
		hazards: e.hazards[d],
		chemistry: e.chemistry[d],
		liquid: e.liquid[d],
		water: e.water[d]
	}), b = _, x = GASES.unfrozen({
		bars: y,
		kelvin: m.kelvin
	});
	if (x > _ * COLLAPSE_SHARE) return g;
	let S = p, C = m;
	for (; x < b * SETTLED_SHARE;) b = x, S = {
		...p,
		pressure: b,
		greenhouse: v * Math.sqrt(b / _)
	}, C = CLIMATE.warm({
		...S,
		molten: !1
	}), x = GASES.unfrozen({
		bars: y,
		kelvin: C.kelvin
	});
	let w = ATMOSPHERE.thinned({
		air: h,
		hazards: e.hazards[d],
		pressure: b
	});
	return e.air[d] = w.air, e.thickness[d] = w.thickness, e.oddity[d] = w.oddity, e.hazards[d] = w.hazards, e.pressure[d] = w.pressure, e.greenhouse[d] = S.greenhouse, {
		place: S,
		warmth: C
	};
}
function seismicOf({ worlds: e, row: d }) {
	return e.heat[d] + Math.min(HOTTEST_TIDE, e.surge[d]);
}
function blanketOf({ worlds: e, row: d, luminosity: f }) {
	if (f > 0 || e.kind[d] === PLANET.JOVIAN) return 1;
	let p = PLANET.gravity({
		mass: e.mass[d],
		diameter: e.diameter[d]
	});
	return CLIMATE.blanket({
		air: e.air[d],
		pressure: e.pressure[d],
		gravity: p
	});
}
function _settle$1({ worlds: e, row: d, sun: f, axis: p, eccentricity: m, years: h, rng: g, scorched: _, glow: v = 0 }) {
	GEOLOGY.melts({
		kind: e.kind[d],
		stress: e.heat[d] + e.surge[d]
	}) && (e.type[d] = PLANET.MELTBALL);
	let y = blanketOf({
		worlds: e,
		row: d,
		luminosity: f.luminosity
	}), b = {
		luminosity: f.luminosity,
		axis: p,
		eccentricity: m,
		years: h,
		tilt: e.tilt[d],
		day: e.day[d],
		facesStar: e.lock[d] === TIDES.STAR,
		heat: (seismicOf({
			worlds: e,
			row: d
		}) + v) * y,
		albedo: e.albedo[d],
		greenhouse: e.greenhouse[d],
		liquid: e.liquid[d],
		pressure: e.pressure[d]
	}, x = _freezeOut({
		worlds: e,
		row: d,
		sun: f,
		place: b,
		warmth: CLIMATE.warm({
			...b,
			molten: e.liquid[d] === MAKEUP.MOLTEN
		})
	}), { place: S } = x, { warmth: C } = x;
	C.kelvin > CLIMATE.BOILING_AWAY && e.liquid[d] !== MAKEUP.MOLTEN && e.kind[d] !== PLANET.JOVIAN && (C = CLIMATE.warm({
		...S,
		liquid: MAKEUP.MOLTEN,
		molten: !0
	}), e.liquid[d] = MAKEUP.MOLTEN, e.water[d] = 0, y > 1 && e.kind[d] === PLANET.TERRESTRIAL && (e.type[d] = TELLURIC));
	let w = e.liquid[d], E = CLIMATE.seas({
		chemistry: e.chemistry[d],
		liquid: w,
		water: e.water[d],
		pressure: S.pressure,
		kelvin: C.kelvin
	});
	e.chemistry[d] = E.chemistry, e.liquid[d] = E.liquid, e.water[d] = E.water, E.liquid !== w && (C = CLIMATE.warm({
		...S,
		liquid: E.liquid,
		molten: !1
	}), e.type[d] = DRIED.get(e.type[d]) ?? e.type[d]), e.kelvin[d] = C.kelvin, e.hottest[d] = C.hottest, e.coldest[d] = C.coldest;
	let D = BIOSPHERE.roll({
		...C,
		rng: g,
		scorched: _,
		age: f.age,
		air: e.air[d],
		thickness: e.thickness[d],
		hazards: e.hazards[d],
		liquid: e.liquid[d]
	});
	e.life[d] = D.life, e.luck[d] = D.luck, e.ecology[d] = D.ecology, e.air[d] = D.air;
}
function _twinOf({ bodies: e, moons: d, body: f, firstMoon: p }) {
	let m = {
		mass: e.mass[f],
		diameter: e.diameter[f]
	};
	for (let e = p; e < d.count; e++) if (MOON$2.isTwin({
		parent: m,
		moon: {
			mass: d.mass[e],
			diameter: d.diameter[e]
		}
	})) return e;
	return NO_TWIN;
}
function _spin({ rng: e, sun: d, bodies: f, moons: p, body: m, firstMoon: h, pressure: g }) {
	let _ = f.size[m], v = f.kind[m] === PLANET.JOVIAN, y = TIDES.rollDay({
		rng: e,
		step: v ? JOVIAN_DAY_STEP : DAY_STEP$1,
		extra: Math.floor(d.age / 2)
	}), b = ORBIT.tilt(e), x = p.size.subarray(h, p.count), S = TIDES.starPull({
		axis: f.axis[m],
		hostMass: d.mass,
		moonSizes: x.reduce((e, d) => e + d, 0)
	}), C = f.years[m] * UNITS.DAYS_PER_YEAR, w = TIDES.STAR, E = _twinOf({
		bodies: f,
		moons: p,
		body: m,
		firstMoon: h
	});
	if (E !== NO_TWIN) C = p.days[E], w = TIDES.MOON;
	else if (!v && _ > 0) {
		let e = p.lock.subarray(h, p.count).reduce((e, d) => e + Number(d === TIDES.PLANET), 0);
		for (let d = h; d < p.count; d++) {
			if (p.lock[d] !== TIDES.PLANET) continue;
			let h = p.distance[d] / f.diameter[m], g = TIDES.moonPull({
				size: p.size[d],
				diameters: h,
				siblings: e - 1
			});
			g < S || (S = g, C = p.days[d], w = TIDES.MOON);
		}
	}
	let D = S + TIDES.grip({
		size: _,
		eccentricity: f.eccentricity[m],
		tilt: b,
		pressure: g,
		age: d.age
	});
	return TIDES.settle({
		rng: e,
		modifier: D,
		period: C * UNITS.HOURS_PER_DAY,
		lock: w,
		day: y,
		tilt: b,
		mutual: E !== NO_TWIN
	});
}
function _lockedType({ type: e, kind: d, sun: f, axis: p }) {
	return d !== PLANET.TERRESTRIAL || e === ACHERONIAN || e === PROTO_TERRESTRIAL ? e : ORBIT.zone({
		luminosity: f.luminosity,
		axis: p
	}) === ORBIT.EPISTELLAR ? JANI_LITHIC : VESPERIAN;
}
function planet(e) {
	let { rng: d, sun: f, bodies: p, moons: m, body: h, firstMoon: g, home: _, envelope: v } = e, y = p.kind[h], b = p.size[h], x = {
		mass: p.mass[h],
		diameter: p.diameter[h]
	}, S = p.axis[h], C = m.size.subarray(g, m.count).reduce((e, d) => e + d, 0), w = GEOLOGY.heat({
		size: b,
		age: f.age,
		density: PLANET.densityOf(x),
		moonSizes: C,
		isMoon: !1
	}), E = ORBIT.zone({
		luminosity: f.luminosity,
		axis: S
	}), D = GEOLOGY.mature({
		rng: d,
		type: p.type[h],
		kind: y,
		zone: E,
		tidal: 0,
		heat: w,
		size: b,
		sun: f
	}), k = PLANET.settleMaterial({
		...x,
		material: p.material[h],
		spectral: f.spectral
	});
	p.material[h] = k;
	let j = {
		rng: d,
		sun: f,
		axis: S,
		kind: y,
		size: b,
		material: k,
		home: _,
		envelope: v,
		...x
	}, N = (e) => CLIMATE.form({
		...j,
		type: e
	}), P = N(D), I = _spin({
		...e,
		pressure: P.pressure
	});
	p.type[h] = I.lock === TIDES.STAR ? _lockedType({
		type: D,
		kind: y,
		sun: f,
		axis: S
	}) : D, p.type[h] !== D && (P = N(p.type[h])), (I.lock === TIDES.STAR || I.lock === TIDES.MOON) && p.trojanAngle[h] === 0 && p.eccentricity[h] > .1 && (p.eccentricity[h] = Math.min(p.eccentricity[h], ORBIT.eccentricity({
		rng: d,
		modifier: YOUTH.stretch(f)
	}))), write({
		worlds: p,
		row: h,
		climate: P,
		spin: I,
		heat: y === PLANET.JOVIAN ? 0 : w
	});
	let R = {
		sun: f,
		axis: S,
		eccentricity: p.eccentricity[h],
		years: p.years[h],
		rng: d,
		scorched: e.scorched
	}, z = {
		bodies: p,
		moons: m,
		body: h,
		firstMoon: g,
		endMoon: m.count,
		axis: S,
		hostMass: f.mass
	};
	y !== PLANET.JOVIAN && (p.surge[h] = SURGES.total({
		...z,
		moon: SURGES.NONE
	}));
	for (let e = g; e < m.count; e++) m.surge[e] = SURGES.total({
		...z,
		moon: e
	});
	let H = y === PLANET.JOVIAN && f.luminosity === 0 ? GEOLOGY.giantKelvin({
		mass: x.mass,
		age: f.age
	}) : 0;
	if (_settle$1({
		...R,
		worlds: p,
		row: h,
		glow: H
	}), p.type[h] === VESPERIAN && !_) {
		let e = RANDOM.create(RANDOM.seedToNumber(`chlorine:${PLANET.seedOf(x)}`));
		e.random() < CHLORINE_CHANCE && (P = CLIMATE.form({
			...j,
			rng: e,
			type: VESPERIAN,
			chlorinated: !0
		}), write({
			worlds: p,
			row: h,
			climate: P,
			spin: I,
			heat: w
		}), _settle$1({
			...R,
			rng: e,
			worlds: p,
			row: h
		}));
	}
	for (let e = g; e < m.count; e++) _settle$1({
		...R,
		worlds: m,
		row: e
	});
}
const CONDITIONS$1 = {
	create: create$4,
	sunlight,
	write,
	seismicOf,
	blanketOf,
	planet
};
var BASE = 10, FACTORS = [
	"Room to live",
	"Air",
	...ATMOSPHERE.HAZARDS.map(TEXT.capitalize),
	"Hydrosphere",
	"Average temperature",
	"Coldest season",
	"Hottest season",
	"Gravity",
	"Star-locked",
	"Quakes",
	"Tides",
	"Asteroid impacts"
], LABELS = [
	"hostile",
	"barely habitable",
	"marginal",
	"habitable in places",
	"suitable",
	"garden world"
], LABEL_ABOVE = Uint8Array.of(0, 2, 4, 6, 8), AIR_MODIFIER = Int8Array.of(-8, -8, 0, -8, -10, -12, -12), CLEAN_MODIFIER = Int8Array.of(0, -3, -1, 0, -1, -3, -12), HAZARD_MODIFIER = Int8Array.of(-3, -1, -3, -3, -2, -1, -2, -4), LIQUID_MODIFIER = Int8Array.of(-4, -2, -2, -2, 0, 0, 0, 0, 0, -1, -2, -2, 0, 0), CHILLING = 253, SWELTERING = 323, GRAVITY_MAX = Float64Array.of(.2, .4, .7, .9, 1.1, 1.4, 2, Infinity), GRAVITY_MODIFIER = Int8Array.of(-4, -2, -1, 1, 0, -1, -3, -6), SMALL = 4, LARGE = 9;
function _air({ air: e, thickness: d }) {
	return d === ATMOSPHERE.UNUSUAL || e === ATMOSPHERE.BREATHABLE ? CLEAN_MODIFIER[d] : AIR_MODIFIER[e];
}
function _hazards({ air: e, hazards: d }) {
	let f = e === ATMOSPHERE.BREATHABLE ? d : 0;
	return HAZARD_MODIFIER.map((e, d) => f & 1 << d ? e : 0);
}
function modifiers(e) {
	let { size: d, liquid: f, kelvin: p, hottest: m, coldest: h, gravity: g, facesStar: _, stress: v, surge: y, bombarded: b } = e;
	return Int8Array.of(d <= SMALL ? -1 : d >= LARGE ? 1 : 0, _air(e), ..._hazards(e), LIQUID_MODIFIER[f], p < CHILLING || p > SWELTERING ? -4 : 0, h < CHILLING ? -2 : 0, m > SWELTERING ? -2 : 0, GRAVITY_MODIFIER[GRAVITY_MAX.findIndex((e) => g <= e)], _ ? -2 : 0, -Math.min(5, Math.floor(v / 100)), -Math.min(2, Math.floor(y / 5)), b ? -2 : 0);
}
function score(e) {
	return Math.max(0, modifiers(e).reduce((e, d) => e + d, BASE));
}
function rank(e) {
	return LABEL_ABOVE.reduce((d, f) => d + Number(e > f), 0);
}
function label$1(e) {
	return LABELS[rank(e)];
}
function isGarden(e) {
	return e > LABEL_ABOVE.at(-1);
}
const HABITABILITY = {
	BASE,
	FACTORS,
	LABELS,
	modifiers,
	score,
	rank,
	label: label$1,
	isGarden
};
var SINGLE = 9, MAJOR_FROM = Float64Array.of(0, .05, .1, .2, .3, .4, .6, .7, .8, .9, .95), MAJOR_TO = Float64Array.of(0, .1, .2, .3, .4, .6, .7, .8, .9, .95, 1), LEAST_MAJOR = .05, MOST_MAJOR = .15, LEAST_MINOR = .01, MOST_MINOR = .05;
function _count({ rng: e, share: d, min: f, max: p }) {
	let m = 0, h = d;
	for (; h > f;) {
		let d = e.uniform({
			min: f,
			max: p
		});
		if (d > h) break;
		h -= d, m++;
	}
	return m;
}
function _split({ rng: e, share: d, gathering: f }) {
	let p = e.uniform({
		min: MAJOR_FROM[f],
		max: MAJOR_TO[f]
	}), m = e.uniform({
		min: .05,
		max: .5
	}) * Math.max(.1, 1 - p), h = p * d, g = h < LEAST_MAJOR ? 0 : f >= SINGLE ? 1 : _count({
		rng: e,
		share: h,
		min: LEAST_MAJOR,
		max: MOST_MAJOR
	}), _ = g > 0 ? h : 0, v = (1 - p) * (1 - m) * d + h - _, y = _count({
		rng: e,
		share: v,
		min: LEAST_MINOR,
		max: MOST_MINOR
	}), b = y > 0 ? v : 0;
	return {
		major: _,
		majorCount: g,
		minor: b,
		minorCount: y,
		small: Math.max(0, d - _ - b)
	};
}
function roll$2({ rng: e, water: d }) {
	let f = DICE.two(e) - 2;
	return {
		land: _split({
			rng: e,
			share: 1 - d,
			gathering: f
		}),
		sea: _split({
			rng: e,
			share: d,
			gathering: f
		})
	};
}
const CONTINENTS = { roll: roll$2 };
var REGIMES = [
	"dead",
	"low",
	"active",
	"extreme"
], DEAD = 0, LOW = 1, EXTREME = 3, REGIME_ABOVE = Uint8Array.of(1, 10, 100), CRUSTS = [
	{
		name: "mature plates",
		note: "Stiff plates drift and sink, as on today's Earth, leaving long mountain chains, deep trenches and wide oceans."
	},
	{
		name: "early plates",
		note: "The first lasting plates, on a world hotter inside than Earth. Mountains are broad but low."
	},
	{
		name: "episodic plates",
		note: "Plates start, stall and start again, so mountains and trenches come in broken stretches."
	},
	{
		name: "sluggish plates",
		note: "Slow plates are carried by the hot rock beneath, squeezing land into very broad highlands."
	},
	{
		name: "ridges only",
		note: "Plates spread apart at ridges in the sea but never sink, so land piles up into plateaus."
	},
	{
		name: "distributed",
		note: "Many small plates bend all the way through, leaving knots of mountains and long island arcs."
	},
	{
		name: "squishy lid",
		note: "Melt from below keeps the crust soft, so it stretches and folds instead of forming lasting plates."
	},
	{
		name: "deformable lid",
		note: "The crust is too weak for plates or tall mountains. Folds are low and volcanoes are almost everywhere."
	},
	{
		name: "drips and plumes",
		note: "One unbroken shell. Hot plumes lift volcanic highlands while cold patches sink into basins."
	},
	{
		name: "heat pipes",
		note: "A very hot interior cools through volcanoes, and lava keeps burying the surface."
	},
	{
		name: "stagnant lid",
		note: "Little heat is left. The crust is one thick, still shell that keeps its old craters and volcanoes."
	},
	{
		name: "young crust",
		note: "The crust has only just hardened, and nothing has reshaped it yet."
	}
], MATURE = 0, EARLY = 1, EPISODIC = 2, SLUGGISH = 3, RIDGES = 4, DISTRIBUTED = 5, SQUISHY = 6, DEFORMABLE = 7, PLUMES = 8, PIPES = 9, STAGNANT = 10, YOUNG = 11, NONE$4 = -1, odds = (...e) => {
	let d = new Float64Array(CRUSTS.length);
	for (let [f, p] of e) d[f] = p;
	return d;
}, COOLED = odds([STAGNANT, 1]), WARM_ICE = odds([SQUISHY, 1]), FORMING = odds([YOUNG, 1]), OVERHEATED = odds([PIPES, 1]), SMALL_ACTIVE = odds([PLUMES, 4], [PIPES, 3], [SQUISHY, 3]), FADING_WET = odds([SLUGGISH, 3], [RIDGES, 3], [STAGNANT, 3], [EPISODIC, 1]), FADING_DRY = odds([STAGNANT, 5], [PLUMES, 3], [SQUISHY, 1], [EPISODIC, 1]), HOT_INTERIOR = odds([PIPES, 4], [SQUISHY, 3], [DEFORMABLE, 2], [PLUMES, 1]), WEAK_CRUST = odds([DEFORMABLE, 5], [SQUISHY, 3], [DISTRIBUTED, 2]), WET_EARLY = odds([EARLY, 4], [EPISODIC, 3], [SLUGGISH, 2], [SQUISHY, 1]), WET_MATURE = odds([MATURE, 5], [SLUGGISH, 2], [EPISODIC, 1], [DISTRIBUTED, 1], [PLUMES, 1]), DRY = odds([PLUMES, 3], [SQUISHY, 3], [EPISODIC, 2], [DEFORMABLE, 1], [DISTRIBUTED, 1]), FORMING_UNTIL = .5, HOT_UNTIL = 1.5, EARLY_UNTIL = 3.7, MELTING = 273.15, BOILING = 373.15, WEAK_KELVIN = 600, WEAK_GRAVITY = 1.5, SNOWBALL = PLANET.type("snowball"), GEO_TIDAL = PLANET.type("geo-tidal"), PROTO = Uint8Array.of(PLANET.type("proto-dwarf"), PLANET.type("proto-terrestrial"));
function regime(e) {
	return REGIME_ABOVE.reduce((d, f) => d + Number(e > f), DEAD);
}
function _setting({ kind: e, type: d, chemistry: f, water: p, kelvin: m, gravity: h, age: g, stress: _ }) {
	let v = regime(_);
	if (v === DEAD) return COOLED;
	if (d === SNOWBALL || d === GEO_TIDAL && f === MAKEUP.METHANE) return v === LOW ? COOLED : WARM_ICE;
	if (g < FORMING_UNTIL || PROTO.includes(d)) return FORMING;
	if (v === EXTREME) return OVERHEATED;
	if (e === PLANET.DWARF) return v === LOW ? COOLED : SMALL_ACTIVE;
	let y = p > 0 && m > MELTING && m < BOILING;
	return v === LOW ? y ? FADING_WET : FADING_DRY : g < HOT_UNTIL ? HOT_INTERIOR : m >= WEAK_KELVIN || h >= WEAK_GRAVITY ? WEAK_CRUST : y ? g < EARLY_UNTIL ? WET_EARLY : WET_MATURE : DRY;
}
function crust({ rng: e, ...d }) {
	return d.kind === PLANET.DWARF || d.kind === PLANET.TERRESTRIAL ? e.weighted(_setting(d)) : NONE$4;
}
const SEISMOLOGY = {
	REGIMES,
	DEAD,
	LOW,
	EXTREME,
	REGIME_ABOVE,
	CRUSTS,
	NONE: NONE$4,
	regime,
	crust
};
var TIERS = [
	"none",
	"minor",
	"complex",
	"vast disk"
], NONE$3 = 0, MINOR = 1, COMPLEX = 2, DISK = 3, JOVIAN_ODDS = Float64Array.of(6, 2, 1, 0), PROTOSTAR_ODDS = Float64Array.of(0, 0, 0, 1), PLANET_ODDS = Float64Array.of(99, 1, 0, 0), RADII_PER_DIAMETER = 2, TINTS = [
	"gold",
	"sand",
	"blue-gray",
	"umber"
], INNER$1 = {
	min: 1.3,
	max: 1.7
}, WIDTH = [
	{
		min: 0,
		max: 0
	},
	{
		min: .15,
		max: .35
	},
	{
		min: .4,
		max: .7
	},
	{
		min: 1.1,
		max: 1.7
	}
], OPACITY = [
	{
		min: 0,
		max: 0
	},
	{
		min: .22,
		max: .35
	},
	{
		min: .35,
		max: .6
	},
	{
		min: .5,
		max: .75
	}
];
function _oddsOf({ kind: e, protostar: d }) {
	return e === PLANET.JOVIAN ? d ? PROTOSTAR_ODDS : JOVIAN_ODDS : PLANET_ODDS;
}
function roll$1({ kind: e, protostar: d, mass: f, diameter: p }) {
	if (e === PLANET.BELT || e === PLANET.DWARF) return null;
	let m = RANDOM.create(RANDOM.seedToNumber(`rings:${PLANET.seedOf({
		mass: f,
		diameter: p
	})}`)), g = m.weighted(_oddsOf({
		kind: e,
		protostar: d
	}));
	if (g === NONE$3) return null;
	let _ = m.randint({
		min: 0,
		max: TINTS.length - 1
	}), v = m.uniform(INNER$1), y = v + m.uniform(WIDTH[g]), b = m.uniform(OPACITY[g]);
	return {
		tier: g,
		tint: _,
		inner: v,
		outer: y,
		reach: g === DISK ? RADII_PER_DIAMETER * DICE.two(m) : y,
		opacity: b
	};
}
const RINGS = {
	TIERS,
	MINOR,
	COMPLEX,
	DISK,
	TINTS,
	roll: roll$1
};
var STABLE_RATIO = 2.8;
function _epistellarOf({ stars: e, star: d }) {
	for (let f = 1; f < e.count; f++) if (e.parent[f] === d && e.role[f] === STAR$2.EPISTELLAR) return f;
	return STAR$2.NO_PARENT;
}
function pairMass({ stars: e, star: d }) {
	let f = _epistellarOf({
		stars: e,
		star: d
	});
	return e.mass[d] + (f === STAR$2.NO_PARENT ? 0 : e.mass[f]);
}
function pairLuminosity({ stars: e, star: d }) {
	let f = _epistellarOf({
		stars: e,
		star: d
	});
	return e.luminosity[d] + (f === STAR$2.NO_PARENT ? 0 : e.luminosity[f]);
}
function isClosePair(e) {
	return e.count < 2 || e.count > 3 || e.role[1] !== STAR$2.EPISTELLAR ? !1 : e.count === 2 || e.parent[2] === STAR$2.PRIMARY;
}
function _stablePass({ axis: e, eccentricity: d, massRatio: f }) {
	return STABLE_RATIO * e * ((1 + f) * (1 + d) / Math.sqrt(1 - d)) ** .4;
}
function _settleTriple(e) {
	let d = e.eccentricity[2], f = e.mass[0] + e.mass[1], p = e.axis[1] * (1 + e.eccentricity[1]), m = Math.max(_stablePass({
		axis: e.axis[1],
		eccentricity: d,
		massRatio: e.mass[2] / f
	}), p * e.mass[1] / f + STAR$2.closestPass({
		stars: e,
		a: 0,
		b: 2
	}), p * e.mass[0] / f + STAR$2.closestPass({
		stars: e,
		a: 1,
		b: 2
	}), e.cleared[0]);
	e.axis[2] = Math.max(e.axis[2], m / (1 - d));
}
function _separate$1({ stars: e, inner: d, outer: f }) {
	let p = pairMass({
		stars: e,
		star: f
	}) / (pairMass({
		stars: e,
		star: 0
	}) + pairMass({
		stars: e,
		star: d
	})), m = e.eccentricity[f], h = e.axis[d] * (1 + e.eccentricity[d]);
	e.axis[f] = Math.max(e.axis[f], _stablePass({
		axis: e.axis[d],
		eccentricity: m,
		massRatio: p
	}), h / (1 - m));
}
function _period({ stars: e, star: d }) {
	let f = e.parent[d], p = e.role[d] === STAR$2.EPISTELLAR ? e.mass[f] + e.mass[d] : pairMass({
		stars: e,
		star: f
	}) + pairMass({
		stars: e,
		star: d
	});
	return ORBIT.years({
		axis: e.axis[d],
		mass: p
	});
}
function settle(e) {
	if (e.count === 3 && isClosePair(e)) _settleTriple(e);
	else {
		let d = Uint8Array.from({ length: e.count }, (e, d) => d).filter((d) => e.parent[d] === STAR$2.PRIMARY).sort((d, f) => e.axis[d] - e.axis[f]);
		for (let f = 1; f < d.length; f++) _separate$1({
			stars: e,
			inner: d[f - 1],
			outer: d[f]
		});
	}
	for (let d = 1; d < e.count; d++) e.years[d] = _period({
		stars: e,
		star: d
	});
}
function outermostAround({ axis: e, eccentricity: d, share: f }) {
	return f < .1 || f > .9 || d > .8 ? 0 : e * (.464 - .38 * f - .631 * d + .586 * f * d + .15 * d ** 2 - .198 * f * d ** 2);
}
function innermostAroundPair({ axis: e, eccentricity: d, share: f }) {
	return f < .1 || f > .5 || d > .7 ? Infinity : e * (1.6 + 5.1 * d - 2.22 * d ** 2 + 4.12 * f - 4.27 * d * f - 5.09 * f ** 2 + 4.61 * d ** 2 * f ** 2);
}
const HIERARCHY = {
	pairMass,
	pairLuminosity,
	isClosePair,
	settle,
	outermostAround,
	innermostAroundPair
};
var BARYCENTER = -1, FARTHEST = ORBIT.axisOf(ORBIT.MAX_NUMBER), TOUCHING_BANDS = 1.02;
function _pack$1({ rows: e, paired: d }) {
	let f = e.map((e) => ({
		...e,
		outermost: Math.min(e.outermost, FARTHEST)
	})).filter((e) => e.innermost < e.outermost);
	return {
		count: f.length,
		paired: d,
		center: Int8Array.from(f, (e) => e.center),
		host: Uint8Array.from(f, (e) => e.center === BARYCENTER ? STAR$2.PRIMARY : e.center),
		innermost: Float64Array.from(f, (e) => e.innermost),
		outermost: Float64Array.from(f, (e) => e.outermost),
		mass: Float64Array.from(f, (e) => e.mass),
		luminosity: Float64Array.from(f, (e) => e.luminosity),
		inclination: Float64Array.from(f, (e) => e.inclination)
	};
}
function _paired(e) {
	let d = e.mass[0] + e.mass[1], f = {
		axis: e.axis[1],
		eccentricity: e.eccentricity[1]
	}, p = f.axis * (1 + f.eccentricity), m = {
		axis: e.axis[2],
		eccentricity: e.eccentricity[2]
	}, h = e.count === 3 ? HIERARCHY.outermostAround({
		...m,
		share: e.mass[2] / (d + e.mass[2])
	}) : Infinity, g = Array.from({ length: e.count }, (g, _) => {
		let v = _ === 2, y = v ? d : d - e.mass[_], b = HIERARCHY.outermostAround({
			...v ? m : f,
			share: y / (e.mass[_] + y)
		});
		return {
			center: _,
			innermost: e.cleared[_],
			outermost: v ? b : Math.min(b, h - p * y / d),
			mass: e.mass[_],
			luminosity: e.luminosity[_],
			inclination: e.inclination[v ? 2 : 1]
		};
	}), _ = HIERARCHY.innermostAroundPair({
		...f,
		share: Math.min(e.mass[0], e.mass[1]) / d
	});
	return g.push({
		center: BARYCENTER,
		innermost: Math.max(_, p * e.mass[1] / d + e.cleared[0], p * e.mass[0] / d + e.cleared[1]),
		outermost: h,
		mass: d,
		luminosity: e.luminosity[0] + e.luminosity[1],
		inclination: e.inclination[1]
	}), g;
}
function _limit({ stars: e, star: d, other: f, gap: p, eccentricity: m }) {
	let h = p * (1 - m);
	return Math.min(h, h * Math.cbrt(HIERARCHY.pairMass({
		stars: e,
		star: d
	}) / (3 * HIERARCHY.pairMass({
		stars: e,
		star: f
	}))) / 3);
}
function _ceiling({ stars: e, star: d }) {
	let f = e.parent[d], p = f === STAR$2.NO_PARENT ? d : f, m = f === STAR$2.NO_PARENT ? Infinity : _limit({
		stars: e,
		star: d,
		other: f,
		gap: e.axis[d],
		eccentricity: e.eccentricity[d]
	});
	for (let f = 1; f < e.count; f++) {
		if (f === d || e.parent[f] !== p || e.role[f] === STAR$2.EPISTELLAR) continue;
		let h = Math.abs(e.axis[f] - e.axis[d]);
		m = Math.min(m, _limit({
			stars: e,
			star: d,
			other: f,
			gap: h,
			eccentricity: e.eccentricity[f]
		}));
	}
	return m;
}
function _separate(e) {
	let d = [];
	for (let f = 0; f < e.count; f++) e.role[f] !== STAR$2.EPISTELLAR && d.push({
		center: f,
		innermost: e.cleared[f],
		outermost: _ceiling({
			stars: e,
			star: f
		}),
		mass: e.mass[f],
		luminosity: HIERARCHY.pairLuminosity({
			stars: e,
			star: f
		}),
		inclination: 0
	});
	return d.sort((d, f) => e.axis[d.center] - e.axis[f.center]);
}
function of(e) {
	let d = HIERARCHY.isClosePair(e);
	return _pack$1({
		rows: d ? _paired(e) : _separate(e),
		paired: d
	});
}
function bands({ stars: e, star: d }) {
	let f = [], p = [], m = Uint8Array.from({ length: e.count }, (e, d) => d).filter((f) => e.parent[f] === d), h = (d) => e.axis[d] * (1 - e.eccentricity[d]);
	for (let d of m.sort((e, d) => h(e) - h(d))) {
		let m = e.axis[d] * (1 + e.eccentricity[d]), g = p.length - 1;
		g >= 0 && h(d) <= p[g] * TOUCHING_BANDS ? p[g] = Math.max(p[g], m) : (f.push(h(d)), p.push(m));
	}
	return {
		from: Float64Array.from(f),
		to: Float64Array.from(p)
	};
}
function width({ regions: e, region: d }) {
	return ORBIT.numberOf(e.outermost[d]) - ORBIT.numberOf(e.innermost[d]);
}
const REGIONS$1 = {
	BARYCENTER,
	FARTHEST,
	TOUCHING_BANDS,
	of,
	bands,
	width
};
var regionsByStars = /* @__PURE__ */ new WeakMap(), NONE$2 = -1, FIRST_LETTER = 65, FIRST_PLANET_LETTER = 98;
function count({ stars: e, bodies: d, moons: f }) {
	return e.count + d.count + f.count;
}
function isStar({ system: e, entity: d }) {
	return d < e.stars.count;
}
function isAdrift({ stars: e }) {
	return e.count === 0;
}
function isRogue({ system: e, entity: d }) {
	return isAdrift(e) && d === STAR$2.PRIMARY;
}
function isMoon({ system: e, entity: d }) {
	return d >= e.stars.count + e.bodies.count;
}
function _isBody(e) {
	return !isStar(e) && !isMoon(e);
}
function moonOf({ system: e, entity: d }) {
	return d - e.stars.count - e.bodies.count;
}
function bodyOf$1({ system: e, entity: d }) {
	return d - e.stars.count;
}
function isBelt(e) {
	return _isBody(e) && e.system.bodies.kind[bodyOf$1(e)] === PLANET.BELT;
}
function beltOf(e) {
	return e.system.belts.body.subarray(0, e.system.belts.count).indexOf(bodyOf$1(e));
}
function sharedHost(e) {
	if (!_isBody(e)) return NONE$2;
	let d = e.system.bodies.sharedWith[bodyOf$1(e)];
	return d === NONE$2 ? NONE$2 : e.system.stars.count + d;
}
function isTrojan(e) {
	return _isBody(e) && e.system.bodies.trojanAngle[bodyOf$1(e)] !== 0;
}
function hostOf(e) {
	return isStar(e) ? e.system.stars.parent[e.entity] : isRogue(e) ? NONE$2 : isMoon(e) ? e.system.stars.count + e.system.moons.body[moonOf(e)] : Math.max(STAR$2.PRIMARY, e.system.bodies.center[bodyOf$1(e)]);
}
function axisOf(e) {
	return isMoon(e) ? e.system.moons.distance[moonOf(e)] : isStar(e) ? e.system.stars.axis[e.entity] : e.system.bodies.axis[bodyOf$1(e)];
}
function childrenOf({ system: e, entity: d }) {
	return Array.from({ length: count(e) }, (e, d) => d).filter((f) => hostOf({
		system: e,
		entity: f
	}) === d && sharedHost({
		system: e,
		entity: f
	}) === NONE$2).sort((d, f) => axisOf({
		system: e,
		entity: d
	}) - axisOf({
		system: e,
		entity: f
	}));
}
function sharersOf({ system: e, entity: d }) {
	return Array.from({ length: count(e) }, (e, d) => d).filter((f) => sharedHost({
		system: e,
		entity: f
	}) === d);
}
function _regionsOf(e) {
	let d = regionsByStars.get(e);
	if (d) return d;
	let f = REGIONS$1.of(e);
	return regionsByStars.set(e, f), f;
}
function sunOf(e) {
	let { stars: d, bodies: f, moons: p } = e.system, m = isMoon(e) ? p.body[moonOf(e)] : bodyOf$1(e), h = {
		axis: f.axis[m],
		eccentricity: f.eccentricity[m],
		age: f.age[m]
	};
	if (isAdrift(e.system)) return {
		...h,
		mass: 0,
		luminosity: 0,
		protostar: !1
	};
	let g = _regionsOf(d), _ = g.center.indexOf(f.center[m]), v = g.host[_];
	return {
		...h,
		mass: g.mass[_],
		luminosity: g.luminosity[_],
		protostar: STAR$2.isProtostar({
			stars: d,
			star: v
		})
	};
}
function rowOf(e) {
	return isMoon(e) ? {
		worlds: e.system.moons,
		row: moonOf(e)
	} : {
		worlds: e.system.bodies,
		row: bodyOf$1(e)
	};
}
function worldOf(e) {
	let { worlds: d, row: f } = rowOf(e), p = d.type[f], m = d.chemistry[f], h = sunOf(e), g = isAdrift(e.system);
	return {
		type: p,
		material: d.material[f],
		kind: d.kind[f],
		diameter: d.diameter[f],
		mass: d.mass[f],
		kelvin: g ? d.kelvin[f] : ORBIT.kelvin(h),
		surface: d.kelvin[f],
		hottest: d.hottest[f],
		heat: d.heat[f],
		thaw: d.kelvin[f] - CLIMATE.FREEZING[m],
		frozen: PLANET.freezes(p) && d.hottest[f] < CLIMATE.FREEZING[m],
		lock: d.lock[f],
		tilt: d.tilt[f],
		day: d.day[f],
		air: d.air[f],
		pressure: d.pressure[f],
		chemistry: m,
		water: d.water[f],
		age: h.age,
		crusted: GEOLOGY.crusted({
			size: d.size[f],
			age: h.age
		}),
		adrift: g
	};
}
function ringsOf(e) {
	return !_isBody(e) || isBelt(e) ? null : RINGS.roll({
		...worldOf(e),
		protostar: sunOf(e).protostar
	});
}
function below(e) {
	return [...sharersOf(e), ...childrenOf(e)];
}
function listed({ system: e, entity: d }) {
	return [d, ...below({
		system: e,
		entity: d
	}).flatMap((d) => listed({
		system: e,
		entity: d
	}))];
}
function above(e) {
	if (e.entity === STAR$2.PRIMARY) return [];
	let d = sharedHost(e), f = d === NONE$2 ? hostOf(e) : d;
	return [...above({
		system: e.system,
		entity: f
	}), f];
}
function _letter(e) {
	return String.fromCharCode(FIRST_LETTER + e);
}
function _starName({ system: e, entity: d }) {
	return e.stars.count === 1 ? "Star" : `Star ${_letter(d)}`;
}
function _centerPrefix(e) {
	if (e.system.stars.count === 1) return "";
	let d = e.system.bodies.center[bodyOf$1(e)];
	return d === REGIONS$1.BARYCENTER ? `${_letter(0)}${_letter(1)}` : _letter(d);
}
function name(e) {
	let { system: d, entity: f } = e;
	if (d.names) return d.names[f];
	if (isStar(e)) return _starName(e);
	if (isRogue(e)) return "Planet";
	if (isMoon(e)) {
		let p = hostOf(e), m = TEXT.roman(childrenOf({
			system: d,
			entity: p
		}).indexOf(f) + 1);
		return isAdrift(d) ? m : `${name({
			system: d,
			entity: p
		})} ${m}`;
	}
	let p = sharedHost(e);
	if (p !== NONE$2) {
		let m = d.bodies.trojanAngle[bodyOf$1(e)], h = sharersOf({
			system: d,
			entity: p
		}).filter((e) => d.bodies.trojanAngle[bodyOf$1({
			system: d,
			entity: e
		})] === m);
		if (m === 0) return `${name({
			system: d,
			entity: p
		})}-${h.indexOf(f) + 1}`;
		let g = h.length > 1 ? `-${h.indexOf(f) + 1}` : "";
		return `${name({
			system: d,
			entity: p
		})} L${m > 0 ? 4 : 5}${g}`;
	}
	let m = isBelt(e), { center: h } = d.bodies, g = bodyOf$1(e), _ = 0;
	for (let e = d.stars.count; e < f; e++) {
		let f = {
			system: d,
			entity: e
		};
		h[bodyOf$1(f)] === h[g] && isBelt(f) === m && sharedHost(f) === NONE$2 && _++;
	}
	let v = _centerPrefix(e);
	return m ? `${v} Belt ${_ + 1}`.trim() : `${v}${String.fromCharCode(FIRST_PLANET_LETTER + _)}`;
}
function designation({ within: e, ...d }) {
	return isRogue(d) ? e : d.system.names ? name(d) : isStar(d) ? d.system.stars.count === 1 ? e : `${e} ${_letter(d.entity)}` : `${e} ${name(d)}`;
}
function label({ within: e, ...d }) {
	return isRogue(d) ? `${e} (planet)` : isStar(d) ? `${designation({
		...d,
		within: e
	})} (star)` : `${name(d)} (${isMoon(d) ? "moon" : "planet"})`;
}
function centerLabel({ within: e, system: d, entity: f }) {
	let p = d.bodies.center[bodyOf$1({
		system: d,
		entity: f
	})];
	return p === REGIONS$1.BARYCENTER ? `${d.names ? `${d.names[0]} and ${d.names[1]}` : `${e} ${_letter(0)} and ${_letter(1)}`} (stars)` : label({
		within: e,
		system: d,
		entity: p
	});
}
const ENTITIES = {
	NONE: NONE$2,
	label,
	centerLabel,
	count,
	isStar,
	isAdrift,
	isRogue,
	isMoon,
	isBelt,
	bodyOf: bodyOf$1,
	moonOf,
	sunOf,
	rowOf,
	worldOf,
	ringsOf,
	beltOf,
	sharedHost,
	isTrojan,
	sharersOf,
	hostOf,
	childrenOf,
	below,
	above,
	listed,
	name,
	designation
};
function _stream({ stage: e, ref: d }) {
	return RANDOM.create(RANDOM.seedToNumber(`${e}:${PLANET.seedOf(ENTITIES.worldOf(d))}`));
}
function _planetRow(e) {
	return ENTITIES.isMoon(e) ? e.system.moons.body[ENTITIES.moonOf(e)] : ENTITIES.bodyOf(e);
}
function _moonsOf(e) {
	let { body: d, count: f } = e.system.moons, p = _planetRow(e);
	return Array.from({ length: f }, (e, d) => d).filter((e) => d[e] === p);
}
function _tides(e) {
	let { stars: d, bodies: f, moons: p } = e.system, m = _planetRow(e), { axis: h, mass: g } = ENTITIES.sunOf(e), _ = _moonsOf(e), v = _[0] ?? 0, y = [], b = ENTITIES.isMoon(e) ? ENTITIES.moonOf(e) : SURGES.NONE;
	return SURGES.each({
		bodies: f,
		moons: p,
		body: m,
		moon: b,
		firstMoon: v,
		endMoon: v + _.length,
		axis: h,
		hostMass: g
	}, ({ source: e, row: p, meters: m }) => {
		let h = e === SURGES.STAR ? Math.max(STAR$2.PRIMARY, p) : d.count + p + (e === SURGES.MOON ? f.count : 0);
		y.push({
			entity: h,
			meters: m
		});
	}), y.sort((e, d) => d.meters - e.meters);
}
function _residual(e) {
	let { worlds: d, row: f } = ENTITIES.rowOf(e), p = ENTITIES.isMoon(e), m = p ? 0 : _moonsOf(e).reduce((d, f) => d + e.system.moons.size[f], 0), h = PLANET.densityOf({
		mass: d.mass[f],
		diameter: d.diameter[f]
	});
	return GEOLOGY.heat({
		size: d.size[f],
		age: ENTITIES.sunOf(e).age,
		density: h,
		moonSizes: m,
		isMoon: p
	});
}
function quakes(e) {
	let { worlds: d, row: f } = ENTITIES.rowOf(e), p = Math.min(d.heat[f], _residual(e)), m = d.heat[f], h = _tides(e), g = d.surge[f], _ = m + g, v = SEISMOLOGY.crust({
		rng: _stream({
			stage: "crust",
			ref: e
		}),
		kind: d.kind[f],
		type: d.type[f],
		chemistry: d.chemistry[f],
		water: d.water[f],
		kelvin: d.kelvin[f],
		gravity: PLANET.gravity(ENTITIES.worldOf(e)),
		age: ENTITIES.sunOf(e).age,
		stress: _
	});
	return {
		residual: p,
		flexing: m - p,
		tides: h,
		surge: g,
		stress: _,
		regime: SEISMOLOGY.regime(_),
		crust: v
	};
}
function continents(e) {
	return CONTINENTS.roll({
		rng: _stream({
			stage: "continents",
			ref: e
		}),
		water: ENTITIES.worldOf(e).water
	});
}
function _bombarded(e) {
	let { bodies: d, belts: f } = e.system, p = _planetRow(e), m = d.axis[p], h = m * d.eccentricity[p];
	return f.body.subarray(0, f.count).some((e, g) => d.center[e] === d.center[p] && f.outer[g] >= m - h && f.inner[g] <= m + h);
}
function setting(e) {
	let { worlds: d, row: f } = ENTITIES.rowOf(e), p = d.surge[f];
	return {
		stress: d.heat[f] + p,
		surge: p,
		size: d.size[f],
		air: d.air[f],
		thickness: d.thickness[f],
		hazards: d.hazards[f],
		liquid: d.liquid[f],
		kelvin: d.kelvin[f],
		hottest: d.hottest[f],
		coldest: d.coldest[f],
		gravity: PLANET.gravity({
			mass: d.mass[f],
			diameter: d.diameter[f]
		}),
		facesStar: d.lock[f] === TIDES.STAR,
		bombarded: _bombarded(e)
	};
}
function faced(e) {
	let { stars: d, bodies: f, moons: p } = e.system, m = _moonsOf(e), h = m[0];
	return d.count + f.count + SURGES.facing({
		bodies: f,
		moons: p,
		body: ENTITIES.bodyOf(e),
		firstMoon: h,
		endMoon: h + m.length
	});
}
const SURVEY = {
	quakes,
	continents,
	setting,
	faced
};
var TECTONIC = PLANET.type("tectonic"), SMALLEST = 7, LARGEST = 9, LONGEST_DAY = 72;
function rollSize(e) {
	return e.randint({
		min: SMALLEST,
		max: LARGEST
	});
}
function bodyOf({ bodies: e }) {
	return e.ecology.subarray(0, e.count).indexOf(BIOSPHERE.HOMEWORLD);
}
function thrives(e) {
	let d = bodyOf(e);
	if (d < 0 || e.bodies.type[d] !== TECTONIC) return !1;
	let f = SURVEY.setting({
		system: e,
		entity: e.stars.count + d
	});
	return f.air === ATMOSPHERE.BREATHABLE && f.hazards === 0 && e.bodies.day[d] <= LONGEST_DAY && BIOSPHERE.isTemperate(f.kelvin) && HABITABILITY.isGarden(HABITABILITY.score(f));
}
const HOMEWORLD = {
	TECTONIC,
	rollSize,
	bodyOf,
	thrives
};
var INNERMOST = 2, MIN_GAP = .6, GAP_SHARE = .03, MIN_SPAN = .25, MAX_SPAN = 200, FARTHEST_SHARE = 1.1, WIDE_SPAN = 60, RANGE_FROM = Float64Array.of(0, .16, .5, 1), RANGE_TO = Float64Array.of(.16, .5, 1, FARTHEST_SHARE), RANGES = RANGE_FROM.length, INNER = 0, CLOSE_DIAMETERS = 8, ROCHE_MARGIN = 1.2, SHREDDING_HEAT = 5e3, CALMING_TRIES = 8, DAY_STEP = 3, TWIN_ECCENTRICITY = .005;
function create$3(e) {
	return {
		count: 0,
		body: new Uint16Array(e),
		kind: new Uint8Array(e),
		type: new Uint8Array(e),
		size: new Int8Array(e),
		diameter: new Float64Array(e),
		mass: new Float64Array(e),
		distance: new Float64Array(e),
		eccentricity: new Float64Array(e),
		inclination: new Float64Array(e),
		days: new Float64Array(e),
		...CONDITIONS$1.create(e)
	};
}
function _reach({ parent: e, axis: d, eccentricity: f, sun: p, count: m }) {
	let h = ORBIT.hillRadius({
		axis: d * (1 - f),
		mass: e.mass,
		hostMass: p.mass
	}) / 2 / e.diameter, g = Math.max(MIN_SPAN, Math.min(h - INNERMOST, MAX_SPAN + m) / FARTHEST_SHARE);
	return {
		innermost: INNERMOST,
		stable: h,
		span: g,
		gap: Math.max(MIN_GAP, g * GAP_SHARE)
	};
}
function _candidate(e) {
	let { rng: d, parent: f, reach: p, sun: m } = e, g = MOON$2.roll({
		...e,
		luminosity: m.luminosity,
		age: m.age,
		largest: YOUTH.largest(m)
	}), _ = Math.cbrt(2 * PLANET.densityOf(f) / PLANET.densityOf(g)) / 2, v = DICE.one(d) + (p.span < WIDE_SPAN ? 1 : 0), y = v <= 3 || MOON$2.isTwin({
		parent: f,
		moon: g
	}) ? d.uniform({
		min: 0,
		max: .16
	}) : v <= 5 ? d.uniform({
		min: .16,
		max: .5
	}) : d.uniform({
		min: .5,
		max: FARTHEST_SHARE
	});
	return {
		...g,
		range: RANGE_TO.findIndex((e) => y <= e),
		rolled: INNERMOST + p.span * y,
		nearest: Math.max(_ * ROCHE_MARGIN, INNERMOST + p.gap),
		radius: g.diameter / f.diameter / 2
	};
}
function _place({ candidates: e, reach: d }) {
	let f = [], p = d.innermost;
	for (let m = 0; m < RANGES; m++) {
		let h = e.filter((e) => e.range === m).sort((e, d) => e.nearest - d.nearest), g = Math.min(d.stable, INNERMOST + d.span * RANGE_TO[m]), _ = h.reduce((e, f) => e + f.radius * 2 + d.gap, 0);
		for (let e of h) {
			_ -= e.radius * 2 + d.gap;
			let h = Math.max(e.nearest, INNERMOST + d.span * RANGE_FROM[m], p + e.radius + d.gap), v = g - _ - e.radius;
			if (v < h - .001) continue;
			let y = Math.min(Math.max(e.rolled, h), v);
			f.push({
				...e,
				at: y
			}), p = y + e.radius;
		}
	}
	return f;
}
function _write(e) {
	let { rng: d, climates: f, moons: p, body: m, parent: h, reach: g, moon: _, axis: v, sun: y, scorched: b } = e, x = _.at * h.diameter, S = MOON$2.isTwin({
		parent: h,
		moon: _
	}), C = ORBIT.moonDays({
		distance: x,
		mass: S ? h.mass + _.mass : h.mass
	}), w = ORBIT.zone({
		luminosity: y.luminosity,
		axis: v
	}), E = PLANET.kindOf(_.size), D = _.range === INNER || _.at <= CLOSE_DIAMETERS, k = MOON$2.rollType({
		..._,
		rng: d,
		parent: h,
		kind: E,
		zone: w,
		close: D,
		scorched: b
	}), j = PLANET.settleMaterial({
		material: _.material,
		mass: _.mass,
		diameter: _.diameter,
		spectral: y.spectral
	}), N = (e) => CLIMATE.form({
		rng: f,
		sun: y,
		axis: v,
		type: e,
		kind: E,
		material: j,
		size: _.size,
		diameter: _.diameter,
		mass: _.mass
	}), P = N(k), I = () => ORBIT.eccentricity({
		rng: d,
		modifier: _.range * 2 - (_.size > 4 ? 6 : 0) + YOUTH.stretch(y)
	}), R = I(), z = TIDES.rollDay({
		rng: f,
		step: DAY_STEP,
		extra: 0
	}), H = ORBIT.tilt(f), U = TIDES.grip({
		size: _.size,
		eccentricity: R,
		tilt: H,
		pressure: P.pressure,
		age: y.age
	}) + TIDES.planetPull({
		diameters: _.at,
		tilt: H,
		mass: h.mass
	}), W = TIDES.settle({
		rng: f,
		modifier: U,
		period: C * UNITS.HOURS_PER_DAY,
		lock: TIDES.PLANET,
		day: z,
		tilt: H,
		mutual: S
	});
	W.lock === TIDES.PLANET && R > .1 && (R = Math.min(R, I())), S && (R = Math.min(R, TWIN_ECCENTRICITY)), R = Math.min(R, 1 - INNERMOST / _.at, g.stable / _.at - 1);
	let q = () => TIDES.heat({
		planet: h,
		moon: _,
		distance: x,
		days: C,
		eccentricity: R
	});
	for (let e = 0; e < CALMING_TRIES && q() > SHREDDING_HEAT; e++) R = d.uniform({
		min: 0,
		max: R / 2
	});
	let J = q();
	if (J > SHREDDING_HEAT) return;
	let X = GEOLOGY.heat({
		size: _.size,
		age: y.age,
		density: PLANET.densityOf(_),
		moonSizes: 0,
		isMoon: !0
	}), Z = GEOLOGY.mature({
		rng: d,
		type: k,
		kind: E,
		zone: w,
		tidal: J,
		heat: X,
		size: _.size,
		sun: y
	});
	Z !== k && (P = N(Z));
	let Q = p.count++;
	p.body[Q] = m, p.kind[Q] = E, p.type[Q] = Z, p.size[Q] = _.size, p.diameter[Q] = _.diameter, p.mass[Q] = _.mass, p.material[Q] = j, p.distance[Q] = x, p.eccentricity[Q] = R, p.inclination[Q] = ORBIT.inclination(d), p.days[Q] = C, CONDITIONS$1.write({
		worlds: p,
		row: Q,
		climate: P,
		spin: W,
		heat: X + J
	});
}
function add(e) {
	let d = _reach(e);
	if (e.count === 0 || d.stable <= INNERMOST) return;
	let f = Array.from({ length: e.count }, () => _candidate({
		...e,
		reach: d
	}));
	for (let p of _place({
		candidates: f,
		reach: d
	})) _write({
		...e,
		reach: d,
		moon: p
	});
}
const MOONS = {
	create: create$3,
	add
};
var ROCKY$1 = 0, EMPTY = 1, GIANT = 2, BELT$2 = 3, ORDINARY = 0, RANDOM_ORBIT = 1, ECCENTRIC = 2, INCLINED = 3, RETROGRADE = 4, TROJAN = 5, LUMINOSITY_MODIFIER = Int8Array.of(3, 3, 3, 2, 1, 0, -1, 0, 0, 0), CROWD_STEPS = Uint8Array.of(6, 10, 13, 16, 18, 21), SPREAD_ATTEMPTS = 6, SPREAD_SHRINK = .7, ORBIT_ATTEMPTS = 12, NONE$1 = -1;
function _anomalyType(e) {
	return e <= 7 ? RANDOM_ORBIT : e === 8 ? ECCENTRIC : e === 9 ? INCLINED : e <= 11 ? RETROGRADE : TROJAN;
}
function rollAnomalies({ rng: e, regions: d, paired: f }) {
	let p = [], m = [], g = d === 0 ? 0 : DICE.two(e) - 9;
	for (let _ = 0; _ < g; _++) {
		let g = _anomalyType(DICE.two(e));
		f && g !== RANDOM_ORBIT && g !== TROJAN || (m.push(g), p.push(e.randint({
			min: 0,
			max: d - 1
		})));
	}
	return {
		region: Uint8Array.from(p),
		type: Uint8Array.from(m)
	};
}
function _rollEmpty({ rng: e, worlds: d }) {
	return d <= 1 ? 0 : Math.max(0, DICE.two(e) - 9);
}
function _baselineIndex({ rng: e, stars: d, regions: f, region: p, total: m }) {
	let g = f.host[p], _ = CROWD_STEPS.filter((e) => m >= e).length - 4 - (d.count - 1) + LUMINOSITY_MODIFIER[d.luminosityClass[g]];
	return d.parent.subarray(0, d.count).some((e, f) => e === g && d.role[f] === STAR$2.EPISTELLAR) && (_ -= 2), SPECTRUM.isRemnant(d.spectral[g]) && (_ -= 2), DICE.two(e) + _;
}
function _baselineNumber({ rng: e, regions: d, region: f, total: p, range: m, index: g }) {
	let _ = ORBIT.numberOf(ORBIT.habitableAxis(d.luminosity[f]));
	if (g >= 1 && g <= p) return _ + (DICE.two(e) - 7) / (_ >= 1 ? 10 : 100);
	if (g < 1) return m.min >= 1 ? _ - g + p + (DICE.two(e) - 2) / 10 : m.min - g / 10 + (DICE.two(e) - 2) / 100;
	let v = _ - g + p, y = v >= 1 ? v + (DICE.two(e) - 7) / 5 : _ + (p - g) / 10 + (DICE.two(e) - 7) / 50;
	return y < 0 ? Math.max(_ - .1, m.min + p / 100) : y;
}
function _fit({ rng: e, number: d, range: f }) {
	if (d >= f.min && d <= f.max) return d;
	let p = Math.abs(DICE.two(e) - 7) / 10;
	return d < f.min ? Math.min(f.max, f.min + p) : Math.max(f.min, f.max - p);
}
function _walkOnce({ rng: e, slots: d, zones: f, first: p, steps: m, start: g, spread: _, direction: v, limit: y }) {
	let b = _, x = g;
	for (let g = p; g < p + m; g++) {
		x += v * (b + (DICE.two(e) - 7) / 10 * b);
		for (let e = 0; e < f.from.length; e++) x <= f.from[e] || x >= f.to[e] || (x = v > 0 ? f.to[e] : f.from[e], b += f.to[e] - f.from[e]);
		if (v * (x - y) > 2e-5) return !1;
		d.number[g] = x, d.spread[g] = b;
	}
	return !0;
}
function _walk(e) {
	let { slots: d, first: f, steps: p, start: m, direction: h, limit: g } = e;
	if (p <= 0) return;
	for (let d = 0; d < SPREAD_ATTEMPTS; d++) if (_walkOnce({
		...e,
		spread: e.spread * SPREAD_SHRINK ** d
	})) return;
	let _ = Math.abs(g - m) / (p + 1);
	for (let e = 0; e < p; e++) d.number[f + e] = m + h * _ * (e + 1), d.spread[f + e] = _;
}
function _layOut({ rng: e, slots: d, zones: f, range: p, total: m, baseline: h }) {
	let { index: g, number: _ } = h, v = {
		rng: e,
		slots: d,
		zones: f
	};
	if (g < 1) {
		_walk({
			...v,
			first: 0,
			steps: m,
			start: _,
			spread: (p.max - _) / (m + 1),
			direction: 1,
			limit: p.max
		});
		return;
	}
	if (g > m) {
		_walk({
			...v,
			first: 0,
			steps: m,
			start: p.min,
			spread: (_ - p.min) / (m + 1),
			direction: 1,
			limit: _
		});
		return;
	}
	let y = (_ - p.min) / g, b = Math.min(y, (p.max - _) / Math.max(1, m - g));
	_walk({
		...v,
		first: 0,
		steps: g - 1,
		start: _,
		spread: y,
		direction: -1,
		limit: p.min
	}), d.number[g - 1] = _, d.spread[g - 1] = y, _walk({
		...v,
		first: g,
		steps: m - g,
		start: _,
		spread: b,
		direction: 1,
		limit: p.max
	});
}
function _randomNumber({ rng: e, range: d }) {
	for (let f = 0; f < ORBIT_ATTEMPTS; f++) {
		let f = DICE.two(e) - 2 + e.randint({
			min: 0,
			max: 10
		}) / 10;
		if (f >= d.min && f <= d.max) return f;
	}
	return Math.min(d.max, Math.max(d.min, 10));
}
function _nearestSpread({ slots: e, ordinary: d, number: f }) {
	let p = 0;
	for (let m = 1; m < d; m++) Math.abs(e.number[m] - f) < Math.abs(e.number[p] - f) && (p = m);
	return d === 0 ? 0 : e.spread[p];
}
function _assign({ rng: e, slots: d, ordinary: f, kind: p, count: m, skip: h, home: g }) {
	let _ = [];
	for (let e = 0; e < f; e++) e !== g && d.kind[e] === ROCKY$1 && (p !== EMPTY || e !== h && d.trojans[e] === 0) && _.push(e);
	for (let f = 0; f < m && _.length > 0; f++) {
		let [f] = _.splice(e.randint({
			min: 0,
			max: _.length - 1
		}), 1);
		d.kind[f] = p;
	}
}
function _reorder({ from: e, to: d, order: f }) {
	for (let p = 0; p < f.length; p++) d[p] = e[f[p]];
	return d;
}
function _sorted(e) {
	let d = Uint8Array.from({ length: e.count }, (e, d) => d).sort((d, f) => e.number[d] - e.number[f]);
	return {
		count: e.count,
		number: _reorder({
			from: e.number,
			to: new Float64Array(e.count),
			order: d
		}),
		spread: _reorder({
			from: e.spread,
			to: new Float64Array(e.count),
			order: d
		}),
		kind: _reorder({
			from: e.kind,
			to: new Uint8Array(e.count),
			order: d
		}),
		anomaly: _reorder({
			from: e.anomaly,
			to: new Uint8Array(e.count),
			order: d
		}),
		trojans: _reorder({
			from: e.trojans,
			to: new Uint8Array(e.count),
			order: d
		}),
		home: d.indexOf(e.home)
	};
}
function place({ rng: e, stars: d, regions: f, region: p, worlds: m, anomalies: h, capital: g }) {
	let _ = m.giants[p], v = m.belts[p], y = _ + v + m.rocky[p], b = _rollEmpty({
		rng: e("empty-orbits"),
		worlds: y
	}), x = y + b, S = {
		min: ORBIT.numberOf(f.innermost[p]),
		max: ORBIT.numberOf(f.outermost[p])
	}, C = h.type.filter((e, d) => h.region[d] === p), w = x + C.length, E = {
		count: x,
		number: new Float64Array(w),
		spread: new Float64Array(w),
		kind: new Uint8Array(w),
		anomaly: new Uint8Array(w),
		trojans: new Uint8Array(w),
		home: NONE$1
	}, D = e("orbit-placement"), k = NONE$1;
	if (x > 0) {
		let m = {
			stars: d,
			regions: f,
			region: p,
			total: x,
			range: S
		}, h = _baselineIndex({
			...m,
			rng: e("baseline-number")
		}), _ = g ? Math.max(1, Math.min(x, h)) : h, v = e("baseline-orbit"), y = _fit({
			rng: v,
			range: S,
			number: _baselineNumber({
				...m,
				rng: v,
				index: _
			})
		}), b = f.paired ? {
			from: new Float64Array(),
			to: new Float64Array()
		} : REGIONS$1.bands({
			stars: d,
			star: f.host[p]
		});
		_layOut({
			rng: D,
			slots: E,
			zones: {
				from: b.from.map(ORBIT.numberOf),
				to: b.to.map(ORBIT.numberOf)
			},
			range: S,
			total: x,
			baseline: {
				index: _,
				number: y
			}
		}), _ >= 1 && _ <= x && (k = _ - 1), g && (E.home = k);
	}
	for (let e of C) {
		if (e === TROJAN) continue;
		let d = E.count++;
		E.number[d] = _randomNumber({
			rng: D,
			range: S
		}), E.spread[d] = _nearestSpread({
			slots: E,
			ordinary: x,
			number: E.number[d]
		}), E.anomaly[d] = e;
	}
	for (let e of C) e === TROJAN && x > 0 && E.trojans[D.randint({
		min: 0,
		max: x - 1
	})]++;
	return _assign({
		rng: D,
		slots: E,
		ordinary: x,
		kind: EMPTY,
		count: b,
		skip: k,
		home: E.home
	}), _assign({
		rng: D,
		slots: E,
		ordinary: x,
		kind: GIANT,
		count: _,
		skip: k,
		home: E.home
	}), _assign({
		rng: D,
		slots: E,
		ordinary: x,
		kind: BELT$2,
		count: v,
		skip: k,
		home: E.home
	}), _sorted(E);
}
const SLOTS = {
	ROCKY: ROCKY$1,
	EMPTY,
	GIANT,
	BELT: BELT$2,
	ORDINARY,
	INCLINED,
	RETROGRADE,
	rollAnomalies,
	place
};
var ALONE = -1, TROJAN_ANGLE = 60, MELTBALL_CHANCE = .2, MOST_PER_YOUNG_SLOT = 18, CROWDED_AXIS = .4, ANOMALY_ECCENTRICITY = Uint8Array.of(0, 2, 5, 2, 2);
function create$2(e) {
	return {
		count: 0,
		center: new Int8Array(e),
		kind: new Uint8Array(e),
		type: new Uint8Array(e),
		size: new Int8Array(e),
		diameter: new Float64Array(e),
		mass: new Float64Array(e),
		age: new Float64Array(e),
		axis: new Float64Array(e),
		eccentricity: new Float64Array(e),
		inclination: new Float64Array(e),
		years: new Float64Array(e),
		sharedWith: new Int16Array(e).fill(ALONE),
		trojanAngle: new Int8Array(e),
		...CONDITIONS$1.create(e)
	};
}
function _scorchedSlots({ rng: e, stars: d, star: f }) {
	return d.luminosityClass[f] === SPECTRUM.III || d.spectral[f] === SPECTRUM.WHITE_DWARF ? e.randint({
		min: 1,
		max: 3
	}) : 0;
}
function _clear({ regions: e, region: d, bands: f, previous: p, floor: m, axis: h, mass: g }) {
	let _ = Math.max(h, m, ORBIT.nextClearAxis({
		axis: p.axis,
		innerMass: p.mass,
		outerMass: g,
		hostMass: e.mass[d]
	}));
	for (let e = 0; e < f.from.length; e++) _ >= f.from[e] && _ <= f.to[e] && (_ = f.to[e] * REGIONS$1.TOUCHING_BANDS);
	return _;
}
function _settle(e) {
	let { regions: d, region: f } = e, p = (p) => PLANET.roll({
		...e,
		rng: e.rng(),
		axis: p,
		luminosity: d.luminosity[f]
	}), m = _clear({
		...e,
		mass: p(e.axis).mass
	});
	if (m < d.innermost[f] * .99999 || m > d.outermost[f] * 1.00001) return null;
	let h = p(m);
	return _clear({
		...e,
		axis: m,
		mass: h.mass
	}) > m * 1.000001 ? null : {
		...h,
		axis: m
	};
}
function _orbit({ rng: e, stars: d, bodies: f, body: p, host: m, anomaly: g, stretch: _ }) {
	let v = {
		stars: d,
		star: m
	}, y = ORBIT.eccentricity({
		rng: e,
		modifier: ANOMALY_ECCENTRICITY[g] + _
	});
	f.eccentricity[p] = Math.min(y, Math.max(0, 1 - STAR$2.radius(v) / f.axis[p])), g === SLOTS.INCLINED || g === SLOTS.RETROGRADE ? f.inclination[p] = (DICE.one(e) + 2) * 10 + e.randint({
		min: 0,
		max: 9
	}) + (g === SLOTS.RETROGRADE ? 90 : 0) : f.inclination[p] = ORBIT.inclination(e);
}
function _crowded({ regions: e, region: d, bands: f, axis: p, spread: m }) {
	let h = ORBIT.numberOf(p), g = (e) => Math.abs(h - ORBIT.numberOf(e)) <= m, _ = e.outermost[d];
	return p < CROWDED_AXIS || f.from.some(g) || f.to.some(g) || _ < REGIONS$1.FARTHEST && g(_);
}
function _surround(e) {
	let { stream: d, climates: f, sun: p, bodies: m, moons: h, body: g, scorched: _, home: v } = e, y = m.axis[g], b = {
		kind: m.kind[g],
		size: m.size[g],
		diameter: m.diameter[g],
		mass: m.mass[g]
	}, x = h.count, S = YOUTH.isForming(p) ? 0 : MOON$2.rollCount({
		rng: d,
		size: b.size,
		crowded: _crowded({
			...e,
			axis: y
		})
	});
	MOONS.add({
		rng: d,
		climates: f,
		moons: h,
		body: g,
		parent: b,
		count: S,
		axis: y,
		eccentricity: m.eccentricity[g],
		sun: p,
		scorched: _
	}), CONDITIONS$1.planet({
		rng: f,
		sun: p,
		bodies: m,
		moons: h,
		body: g,
		firstMoon: x,
		scorched: _,
		home: v
	});
}
function _record({ regions: e, region: d, bodies: f, sun: p, kind: m, size: h, planet: g }) {
	let _ = f.count++;
	return f.center[_] = e.center[d], f.kind[_] = m, f.type[_] = g.type, f.size[_] = h, f.diameter[_] = g.diameter, f.mass[_] = g.mass, f.age[_] = p.age, f.material[_] = g.material, f.axis[_] = g.axis, f.years[_] = ORBIT.years({
		axis: g.axis,
		mass: e.mass[d]
	}), f.inclination[_] = e.inclination[d], _;
}
function _addSharer(e) {
	let { stream: d, sun: f, bodies: p, body: m, axis: h } = e, { luminosity: g, age: _ } = f, v = PLANET.roll({
		...e,
		rng: d,
		type: PLANET.ANY_TYPE,
		scorched: !1,
		luminosity: g,
		age: _
	}), y = _record({
		...e,
		planet: {
			...v,
			axis: h
		}
	});
	return p.sharedWith[y] = m, y;
}
function _addTrojan(e) {
	let { stream: d, climates: f, sun: p, bodies: m, moons: g, body: _ } = e, v = m.axis[_], y = PLANET.rollRockyKind({
		rng: d,
		zone: ORBIT.zone({
			luminosity: p.luminosity,
			axis: v
		})
	}), { kind: b, size: x } = YOUTH.grow({
		sun: p,
		kind: y,
		size: PLANET.rollSize({
			rng: d,
			kind: y
		})
	});
	if (b === PLANET.BELT) return;
	let S = _addSharer({
		...e,
		kind: b,
		size: x,
		axis: v
	});
	m.eccentricity[S] = m.eccentricity[_], m.inclination[S] = m.inclination[_], m.trojanAngle[S] = DICE.one(d) <= 3 ? -TROJAN_ANGLE : TROJAN_ANGLE, CONDITIONS$1.planet({
		rng: f,
		sun: p,
		bodies: m,
		moons: g,
		body: S,
		firstMoon: g.count,
		scorched: !1
	});
}
function _addBelt({ stream: e, regions: d, region: f, slots: p, bodies: m, belts: h, sun: g, body: _, slot: v }) {
	BELTS.add({
		rng: e,
		belts: h,
		regions: d,
		region: f,
		body: _,
		axis: m.axis[_],
		spread: p.spread[v],
		age: g.age,
		besideGiant: p.kind[v - 1] === SLOTS.GIANT || p.kind[v + 1] === SLOTS.GIANT,
		outermost: v === p.count - 1,
		vast: g.primordial || YOUTH.isForming(g)
	});
}
function _nearbyAxis({ stream: e, regions: d, region: f, slots: p, bodies: m, body: g, slot: _ }) {
	let v = ORBIT.numberOf(m.axis[g]) + (DICE.two(e) - 7) / 10 * p.spread[_];
	return Math.max(d.innermost[f], Math.min(d.outermost[f], ORBIT.axisOf(v)));
}
function _addChunk(e) {
	let { stream: d, climates: f, stars: p, regions: m, region: h, bodies: g, moons: _, sun: v, size: y, stretch: b } = e, x = _addSharer({
		...e,
		kind: PLANET.kindOf(y),
		axis: _nearbyAxis(e)
	}), S = m.host[h];
	m.paired || _orbit({
		rng: d,
		stars: p,
		bodies: g,
		body: x,
		host: S,
		anomaly: SLOTS.ORDINARY,
		stretch: YOUTH.stretch(v) + b
	}), CONDITIONS$1.planet({
		rng: f,
		sun: v,
		bodies: g,
		moons: _,
		body: x,
		firstMoon: _.count,
		scorched: !1
	});
}
function _surroundYoung(e) {
	let { stream: d, bodies: f, sun: p, body: m, chunks: g } = e;
	if (p.protostar) {
		let d = {
			...PLANET.EMPTY_BELT,
			axis: f.axis[m]
		};
		_addBelt({
			...e,
			body: _record({
				...e,
				kind: PLANET.BELT,
				size: PLANET.NO_SIZE,
				planet: d
			})
		});
	}
	for (let f = 0; f < g; f++) {
		let f = YOUTH.chunkSize({
			sun: p,
			die: DICE.one(d)
		});
		f >= 0 && _addChunk({
			...e,
			size: f,
			stretch: YOUTH.CHUNK_STRETCH
		});
	}
	p.primordial && DICE.one(d) === 6 && _addChunk({
		...e,
		size: Math.min(YOUTH.largest(p), DICE.one(d)),
		stretch: YOUTH.NEIGHBOR_STRETCH
	});
}
function fill(e) {
	let { rng: d, stars: f, regions: p, region: m, slots: h, bodies: g, draft: _ } = e, v = p.host[m], y = CONDITIONS$1.sunlight({
		stars: f,
		regions: p,
		region: m
	}), { luminosity: b, age: x } = y, S = d("bodies"), C = p.paired ? {
		from: new Float64Array(),
		to: new Float64Array()
	} : REGIONS$1.bands({
		stars: f,
		star: v
	}), w = _scorchedSlots({
		rng: S,
		stars: f,
		star: v
	}), E = {
		axis: 0,
		mass: 0
	}, D = 0, k = !0, j = _ ? h.home + 1 : h.count;
	for (let N = 0; N < j; N++) {
		let j = h.kind[N];
		if (j === SLOTS.EMPTY) continue;
		let P = ORBIT.axisOf(h.number[N]), I = ORBIT.zone({
			luminosity: b,
			axis: P
		}), R = N === h.home, z = R ? PLANET.TERRESTRIAL : j === SLOTS.GIANT ? PLANET.JOVIAN : j === SLOTS.BELT ? PLANET.BELT : PLANET.rollRockyKind({
			rng: S,
			zone: I
		}), H = R ? HOMEWORLD.rollSize(S) : PLANET.rollSize({
			rng: S,
			kind: z
		}), { kind: U, size: W, chunks: q } = YOUTH.grow({
			sun: y,
			kind: z,
			size: H
		}), J = R ? HOMEWORLD.TECTONIC : PLANET.ANY_TYPE;
		if (k && I === ORBIT.EPISTELLAR && U === PLANET.DWARF && S.random() <= MELTBALL_CHANCE) {
			let e = ORBIT.heatedAxis({
				luminosity: b,
				kelvin: S.uniform({
					min: 1e3,
					max: 2e3
				})
			});
			e > p.innermost[m] && (P = e, J = PLANET.MELTBALL);
		}
		k = !1;
		let X = w-- > 0, Z = _settle({
			rng: () => d(`physical:${N}`),
			regions: p,
			region: m,
			bands: C,
			previous: E,
			floor: D,
			axis: P,
			kind: U,
			size: W,
			type: J,
			scorched: X,
			age: x
		});
		if (!Z) continue;
		let Q = _record({
			...e,
			sun: y,
			kind: U,
			size: W,
			planet: Z
		});
		if (D = Z.axis, U === PLANET.BELT) {
			_addBelt({
				...e,
				stream: S,
				sun: y,
				body: Q,
				slot: N
			});
			continue;
		}
		E = Z, p.paired || _orbit({
			rng: S,
			stars: f,
			bodies: g,
			body: Q,
			host: v,
			anomaly: h.anomaly[N],
			stretch: YOUTH.stretch(y)
		});
		let $ = d(`climate:${N}`);
		(R || !_) && _surround({
			...e,
			stream: d(`moons:${N}`),
			climates: $,
			sun: y,
			body: Q,
			bands: C,
			spread: h.spread[N],
			scorched: X,
			home: R
		}), R && (g.life[Q] = BIOSPHERE.SAPIENCE, g.ecology[Q] = BIOSPHERE.HOMEWORLD);
		for (let d = 0; d < h.trojans[N]; d++) _addTrojan({
			...e,
			stream: S,
			climates: $,
			sun: y,
			body: Q
		});
		YOUTH.isYoung(y) && _surroundYoung({
			...e,
			stream: d(`youth:${N}`),
			climates: $,
			sun: y,
			body: Q,
			slot: N,
			chunks: q
		});
	}
}
const BODIES = {
	ALONE,
	MOST_PER_YOUNG_SLOT,
	create: create$2,
	fill
};
var GROWTH = 2, columnsByRows = /* @__PURE__ */ new WeakMap();
function create$1({ bodies: e, belts: d, moons: f } = {
	bodies: 0,
	belts: 0,
	moons: 0
}) {
	return {
		bodies: BODIES.create(e),
		belts: BELTS.create(d),
		moons: MOONS.create(f)
	};
}
function _columnsOf(e) {
	let d = columnsByRows.get(e);
	if (d) return d;
	let f = Object.values(e).filter((e) => ArrayBuffer.isView(e));
	return columnsByRows.set(e, f), f;
}
function _cleared({ rows: e, capacity: d, create: f }) {
	let p = _columnsOf(e), m = p[0].length;
	if (m < d) return f(Math.max(d, m * GROWTH));
	for (let d of p) d.fill(0, 0, e.count);
	return e.count = 0, e;
}
function clear({ room: e, capacities: d }) {
	if (!e) return create$1(d);
	let f = e.bodies.count;
	return e.bodies = _cleared({
		rows: e.bodies,
		capacity: d.bodies,
		create: BODIES.create
	}), e.bodies.sharedWith.fill(BODIES.ALONE, 0, f), e.belts = _cleared({
		rows: e.belts,
		capacity: d.belts,
		create: BELTS.create
	}), e.moons = _cleared({
		rows: e.moons,
		capacity: d.moons,
		create: MOONS.create
	}), e;
}
const ROOM = {
	create: create$1,
	clear
};
var ROCKY = 3, ODDS = Float64Array.of(3, 2, 1, 4), LARGE_ROCKY_SIZE = 9, ENVELOPE_CHANCE = .5, AGE = {
	min: 1,
	max: 13
}, NOWHERE = Infinity;
function _build(e) {
	let d = e.weighted(ODDS);
	if (d !== ROCKY) return {
		kind: PLANET.JOVIAN,
		size: PLANET.SMALL_JOVIAN + d,
		type: PLANET.ANY_TYPE
	};
	let f = PLANET.TERRESTRIAL;
	return {
		kind: f,
		size: LARGE_ROCKY_SIZE + DICE.one(e),
		type: PLANET.rollType({
			rng: e,
			zone: ORBIT.OUTER,
			kind: f,
			scorched: !1
		})
	};
}
function generate$2({ stars: e, seed: d, room: f }) {
	let p = (e) => RANDOM.create(RANDOM.seedToNumber(`rogue-${e}:${d}`)), m = p("planet"), h = p("climate"), g = ROOM.clear({
		room: f,
		capacities: {
			bodies: 1,
			belts: 0,
			moons: MOON$2.MOST_PER_GIANT
		}
	}), { bodies: _, moons: v } = g, { kind: y, size: b, type: x } = _build(m), S = {
		luminosity: 0,
		mass: 0,
		age: m.uniform(AGE),
		spectral: SPECTRUM.Y,
		protostar: !1,
		primordial: !1,
		irradiated: !1
	}, C = PLANET.roll({
		rng: m,
		kind: y,
		size: b,
		type: x,
		scorched: !1,
		axis: NOWHERE,
		luminosity: S.luminosity,
		age: S.age
	});
	_.count = 1, _.kind[0] = y, _.type[0] = C.type, _.size[0] = b, _.diameter[0] = C.diameter, _.mass[0] = C.mass, _.age[0] = S.age, _.material[0] = C.material, _.axis[0] = NOWHERE, _.years[0] = NOWHERE;
	let w = {
		kind: y,
		size: b,
		diameter: C.diameter,
		mass: C.mass
	}, E = p("moons"), D = MOON$2.rollCount({
		rng: E,
		size: b,
		crowded: !0
	});
	MOONS.add({
		rng: E,
		climates: h,
		moons: v,
		body: 0,
		parent: w,
		count: D,
		axis: NOWHERE,
		eccentricity: 0,
		sun: S,
		scorched: !1
	});
	let k = p("envelope"), j = y !== PLANET.JOVIAN && k.random() < ENVELOPE_CHANCE ? ATMOSPHERE.primordial(k) : void 0;
	return CONDITIONS$1.planet({
		rng: h,
		sun: S,
		bodies: _,
		moons: v,
		body: 0,
		firstMoon: 0,
		scorched: !1,
		envelope: j
	}), {
		stars: e,
		...g
	};
}
const ROGUE = { generate: generate$2 };
var MAX_STARS = 8, COMPANION_TARGET = 11, ECCENTRIC_COMPANION = 2, OLD_AGE = 1, ADRIFT_CHANCE = .01;
function _empty() {
	return {
		count: 0,
		parent: new Int8Array(MAX_STARS),
		role: new Uint8Array(MAX_STARS),
		spectral: new Uint8Array(MAX_STARS),
		luminosityClass: new Uint8Array(MAX_STARS),
		subtype: new Uint8Array(MAX_STARS),
		mass: new Float64Array(MAX_STARS),
		diameter: new Float64Array(MAX_STARS),
		temperature: new Float64Array(MAX_STARS),
		luminosity: new Float64Array(MAX_STARS),
		age: new Float64Array(MAX_STARS),
		cleared: new Float64Array(MAX_STARS),
		axis: new Float64Array(MAX_STARS),
		eccentricity: new Float64Array(MAX_STARS),
		inclination: new Float64Array(MAX_STARS),
		years: new Float64Array(MAX_STARS)
	};
}
function _orbitNumber({ rng: e, stars: d, parent: f, role: p }) {
	let m = DICE.one(e);
	return p === STAR$2.INNER ? Math.max(.5, m - 1) : p === STAR$2.OUTER ? m + 5 : p === STAR$2.DISTANT ? m + 11 : SPECTRUM.isGiant(d.luminosityClass[f]) ? m * ORBIT.numberOf(d.cleared[f]) : m / 10 + (DICE.two(e) - 7) / 100;
}
function _add(e) {
	let { rng: d, stars: f, parent: p, role: m, sunlike: h = !1 } = e, g = f.count++;
	if (f.parent[g] = p, f.role[g] = m, STAR$2.roll({
		rng: d,
		stars: f,
		star: g,
		sunlike: h
	}), p === STAR$2.NO_PARENT) return g;
	let _ = _orbitNumber(e), v = f.parent[p] === STAR$2.NO_PARENT ? 0 : 1, y = _ < 1 && f.age[g] > OLD_AGE ? 1 : 0, b = ORBIT.eccentricity({
		rng: d,
		modifier: ECCENTRIC_COMPANION + v - y
	}), x = Math.max(f.cleared[p], STAR$2.closestPass({
		stars: f,
		a: g,
		b: p
	}));
	return f.eccentricity[g] = b, f.inclination[g] = ORBIT.inclination(d), f.axis[g] = Math.max(ORBIT.axisOf(_), x / (1 - b)), g;
}
function _companionTarget({ stars: e, star: d }) {
	let f = e.spectral[d], p = e.luminosityClass[d];
	return f > SPECTRUM.M ? COMPANION_TARGET + 1 : p < SPECTRUM.V || f <= SPECTRUM.F ? COMPANION_TARGET - 1 : f === SPECTRUM.M ? COMPANION_TARGET + 1 : COMPANION_TARGET;
}
function _addCompanions({ rng: e, stars: d, star: f, target: p }) {
	let m = d.spectral[f];
	if (!(m === SPECTRUM.Y || m === SPECTRUM.NEUTRON_STAR || m === SPECTRUM.BLACK_HOLE) && (DICE.two(e) >= p && _add({
		rng: e,
		stars: d,
		parent: f,
		role: STAR$2.EPISTELLAR
	}), d.parent[f] === STAR$2.NO_PARENT)) for (let m of [
		STAR$2.INNER,
		STAR$2.OUTER,
		STAR$2.DISTANT
	]) DICE.two(e) >= p && _addCompanions({
		rng: e,
		stars: d,
		star: _add({
			rng: e,
			stars: d,
			parent: f,
			role: m
		}),
		target: p
	});
}
function _alignAges(e) {
	if (SPECTRUM.isRemnant(e.spectral[0])) return;
	let d = e.age.reduce((e, d) => Math.max(e, d));
	for (let f = 0; f < e.count; f++) SPECTRUM.isRemnant(e.spectral[f]) || (e.age[f] = d);
}
function seedOf({ seed: e, system: d }) {
	return RANDOM.seedToNumber(`galaxy:${RANDOM.seedToNumber(e)}:${d}`);
}
function _isAdrift(e) {
	return e.capital !== !0 && RANDOM.create(RANDOM.seedToNumber(`adrift:${seedOf(e)}`)).random() < ADRIFT_CHANCE;
}
function roll(e) {
	if (_isAdrift(e)) return _empty();
	let d = e.capital === !0, f = RANDOM.create(seedOf(e)), p = _empty(), m = _add({
		rng: f,
		stars: p,
		parent: STAR$2.NO_PARENT,
		role: STAR$2.PRIMARY,
		sunlike: d
	});
	return d || _addCompanions({
		rng: f,
		stars: p,
		star: m,
		target: _companionTarget({
			stars: p,
			star: m
		})
	}), HIERARCHY.settle(p), _alignAges(p), p;
}
const SYSTEM_STARS = {
	MAX_STARS,
	seedOf,
	roll
};
var GIANTS_BY_ROLL = Uint8Array.of(1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 6), BELTS_BY_ROLL = Uint8Array.of(1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3);
function _byRoll({ table: e, roll: d }) {
	return e[Math.max(0, Math.min(e.length - 1, d))];
}
function _remnantKeepsWorlds({ rng: e, stars: d }) {
	let f = DICE.two(e), p = d.spectral.subarray(0, d.count), m = 0;
	return p.filter(SPECTRUM.isRemnant).length >= 2 && (m -= 2), p.includes(SPECTRUM.NEUTRON_STAR) && (m -= 2), p.includes(SPECTRUM.BLACK_HOLE) && (m -= 4), f === 12 || f + m >= 8;
}
function _counts({ rng: e, stars: d }) {
	let f = d.spectral[0], p = SPECTRUM.isRemnant(f);
	if (p && !_remnantKeepsWorlds({
		rng: e,
		stars: d
	})) return {
		giants: 0,
		belts: 0,
		rocky: 0
	};
	let m = d.spectral.subarray(0, d.count).filter(SPECTRUM.isRemnant).length, g = 0;
	if (DICE.two(e) < (p ? 6 : 10)) {
		let _ = DICE.two(e) - m;
		d.count === 1 && d.luminosityClass[0] === SPECTRUM.V && (_ += 1), (p || SPECTRUM.isBrownDwarf(f)) && (_ -= 2), d.count >= 4 && --_, g = _byRoll({
			table: GIANTS_BY_ROLL,
			roll: _
		});
	}
	let _ = {
		stars: d,
		star: 0
	}, v = STAR$2.isPrimordial(_), y = 0;
	if (DICE.two(e) >= (p ? 6 : 8) - (v ? 4 : 0)) {
		let f = DICE.two(e) + m;
		g > 0 && (f += 1), STAR$2.isProtostar(_) && (f += 3), v && (f += 2), p && (f += 1), d.count >= 2 && (f += 1), y = _byRoll({
			table: BELTS_BY_ROLL,
			roll: f
		});
	}
	let b = (p ? DICE.one(e) : DICE.two(e)) - 2 - m, x = e.randint({
		min: 1,
		max: 3
	});
	return {
		giants: g,
		belts: y,
		rocky: b < 3 ? x + 2 : b + x - 1
	};
}
function _spread({ total: e, widths: d }) {
	let f = d.reduce((e, d) => e + d, 0), p = e;
	return Int32Array.from(d, (m, h) => {
		let g = h === d.length - 1 ? p : e * (m / f), _ = h === 0 ? Math.ceil(g) : Math.floor(g);
		return p -= _, _;
	});
}
function allocate({ rng: e, stars: d, regions: f }) {
	let p = Float64Array.from({ length: f.count }, (e, d) => REGIONS$1.width({
		regions: f,
		region: d
	})), { giants: m, belts: h, rocky: g } = _counts({
		rng: e,
		stars: d
	});
	return {
		giants: _spread({
			total: m,
			widths: p
		}),
		belts: _spread({
			total: h,
			widths: p
		}),
		rocky: _spread({
			total: g,
			widths: p
		})
	};
}
const WORLDS = { allocate };
function _mostMoons({ kind: e, count: d }) {
	let f = 0;
	for (let p = 0; p < d; p++) e[p] === SLOTS.GIANT ? f += MOON$2.MOST_PER_GIANT : e[p] === SLOTS.ROCKY && (f += MOON$2.MOST_PER_ROCKY);
	return f;
}
function _mostBodies({ slots: e, young: d }) {
	let f = e.trojans.reduce((e, d) => e + d, 0);
	return e.count * (d ? BODIES.MOST_PER_YOUNG_SLOT : 1) + f;
}
function _around({ stars: e, seed: d, capital: f, draft: p, room: m }) {
	let h = (e) => RANDOM.create(RANDOM.seedToNumber(`${e}:${d}`)), g = REGIONS$1.of(e), _ = WORLDS.allocate({
		rng: h("world-type-counts"),
		stars: e,
		regions: g
	}), v = SLOTS.rollAnomalies({
		rng: h("anomalous-orbits"),
		regions: g.count,
		paired: g.paired
	}), y = Array.from({ length: g.count }, (p, m) => {
		let h = g.paired ? g.center[m] === REGIONS$1.BARYCENTER ? "binary:0" : `star:${g.center[m]}` : g.center[m], y = (e) => RANDOM.create(RANDOM.seedToNumber(`${e}:${d}:${h}`));
		return {
			rng: y,
			region: m,
			slots: SLOTS.place({
				rng: y,
				stars: e,
				regions: g,
				region: m,
				worlds: _,
				anomalies: v,
				capital: f
			})
		};
	}), b = y.reduce((d, { region: f, slots: p }) => d + _mostBodies({
		slots: p,
		young: YOUTH.isYoung(CONDITIONS$1.sunlight({
			stars: e,
			regions: g,
			region: f
		}))
	}), 0), x = y.reduce((e, { slots: d }) => e + _mostMoons(d), 0), S = ROOM.clear({
		room: m,
		capacities: {
			bodies: b,
			belts: b,
			moons: x
		}
	});
	for (let { rng: d, region: f, slots: m } of y) BODIES.fill({
		rng: d,
		stars: e,
		regions: g,
		region: f,
		slots: m,
		draft: p,
		...S
	});
	return {
		stars: e,
		...S
	};
}
function _aroundCapital({ room: e = ROOM.create(), ...d }) {
	for (let f = 0;; f++) {
		let p = {
			...d,
			room: e,
			seed: f === 0 ? d.seed : `${d.seed}:home:${f}`,
			capital: !0
		};
		if (!HOMEWORLD.thrives(_around({
			...p,
			draft: !0
		}))) continue;
		let m = _around({
			...p,
			draft: !1
		});
		if (HOMEWORLD.thrives(m)) return m;
	}
}
function generate$1({ room: e, ...d }) {
	let f = SYSTEM_STARS.roll(d), p = String(SYSTEM_STARS.seedOf(d));
	return f.count === 0 ? ROGUE.generate({
		stars: f,
		seed: p,
		room: e
	}) : d.capital ? _aroundCapital({
		stars: f,
		seed: p,
		room: e
	}) : _around({
		stars: f,
		seed: p,
		room: e,
		capital: !1,
		draft: !1
	});
}
const SYSTEM = { generate: generate$1 }, LAYOUT = {
	SYSTEM: 168,
	STARS: 8,
	STAR: 16,
	REGIONS: 136,
	REGION: 8,
	BODY: 48,
	MOON: 32,
	BELT: 8,
	COUNTERS: 8
};
var climate_default = "const WATER = 1; const AMMONIA = 2; const METHANE = 3; const SULFUR = 4; const CHLORINE = 5;\nstruct Makeup { code: i32, liquid: i32, chem: i32, crust: i32 }\nfn cold(r: ptr<function, u32>, zone: i32, shift: i32, wettest: i32) -> i32 {\n	let roll = d6(r) + select(0, 2, zone == 2) + shift;\n	return select(select(3, 2, roll <= wettest + 2), 1, roll <= wettest);\n}\nfn rich(r: ptr<function, u32>) -> i32 { let roll = two(r); return select(select(5, 4, roll <= 11), 1, roll <= 8); }\nfn foul(r: ptr<function, u32>) -> i32 { return select(11, 10, rnd(r) < 0.8); }\nfn airCode(r: ptr<function, u32>, size: i32, chem: i32) -> i32 { if (chem == 1) { return clamp(two(r) - 7 + size, 2, 9); } return foul(r); }\nfn rollMakeup(r: ptr<function, u32>, t: i32, size: i32, zone: i32, chlorinated: bool, home: bool) -> Makeup {\n	if (home) { return Makeup(6, ri(r, 5, 9), 1, 0); }\n	let shift = select(select(0, 4, sun.sp == 6), 2, sun.sp == 5);\n	var m = Makeup(0, 0, 0, 0);\n	switch (t) {\n		case 11, 14: { m.code = 1; }\n		case 16: { m.code = 1; m.crust = 2; }\n		case 15: { m = Makeup(14, 13, 0, 2); }\n		case 3, 21, 22, 23: { m.code = 1; m.liquid = 12; }\n		case 10: { m.code = select(12, 11, ri(r, 1, 3) == 1); }\n		case 20: { if (d6(r) > 3) { m.code = foul(r); } }\n		case 12: { m.code = 13; if (d6(r) > 2) { m.liquid = two(r) - 2; } }\n		case 4: { m.code = select(1, 10, d6(r) + size - 6 >= 2); m.liquid = clamp(two(r) + size - 11, 0, 11); }\n		case 1: { m.liquid = clamp(two(r) + size - 11 + 2 * (zone - 1), 0, 10); }\n		case 2: {\n			m.chem = cold(r, zone, 0, 4); m.crust = 1;\n			m.code = select(1, 0, d6(r) <= 4);\n			if (d6(r) <= 2) { m.liquid = 10; } else { m.liquid = max(1, two(r) - 2); }\n		}\n		case 18: {\n			m.chem = cold(r, zone, 0, 4); m.code = 1;\n			if (d6(r) > 3) { m.code = foul(r); }\n			m.liquid = clamp(two(r) + size - 7 - select(0, 4, m.code == 1), 0, 10);\n		}\n		case 5: {\n			m.chem = cold(r, zone, select(0, -2, zone == 0), 4);\n			m.code = airCode(r, size, m.chem);\n			let a = d3(r); m.liquid = a + d3(r) - 2;\n			m.crust = select(0, 1, m.chem == 3);\n		}\n		case 7: { m.chem = cold(r, zone, shift, 6); m.code = airCode(r, size, m.chem); m.liquid = ri(r, 1, 3); }\n		case 19: { m.chem = select(1, 5, chlorinated); m.code = airCode(r, size, m.chem); m.liquid = max(1, two(r) - 2); }\n		case 8: {\n			m.chem = cold(r, zone, shift, 6);\n			let die = d6(r);\n			if (m.chem == 1) { m.code = clamp(two(r) + size - 6 - shift / 2, 2, 12); } else { m.code = select(select(12, 10, die <= 4), 1, die == 1); }\n			m.liquid = select(11, 10, rnd(r) < 5.0 / 6.0);\n		}\n		case 13: {\n			m.chem = 3;\n			if (d6(r) + shift <= 6) { m.chem = rich(r); }\n			m.code = min(d6(r) + 8, 13); m.liquid = 11;\n		}\n		case 9: {\n			m.chem = cold(r, zone, shift, 6);\n			if (m.chem == 1) { m.chem = rich(r); }\n			m.code = airCode(r, size, m.chem); m.liquid = ri(r, 4, 9);\n		}\n		default: {}\n	}\n	return m;\n}\n\nstruct Air { air: i32, thick: i32, odd: i32, haz: u32, pressure: f32 }\nconst AIR_THICK = array<i32, 8>(1, 1, 2, 2, 3, 3, 4, 4);\nconst EXO_THICK = array<i32, 13>(1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5);\nconst MIN_BAR = array<f32, 9>(0.0, 0.1, 0.43, 0.7, 1.5, 2.5, 0.7, 100.0, 1000.0);\nconst MAX_BAR = array<f32, 9>(0.0009, 0.42, 0.69, 1.49, 2.49, 10.0, 1.49, 1000.0, 5000.0);\nfn rollAir(r: ptr<function, u32>, code0: i32, t: i32, size: i32, gravity: f32, liquid: i32, warmth: f32) -> Air {\n	var a = Air(0, 0, 0, 0u, 0.0);\n	var tainted = false; var caustic = false; var strange = false;\n	let hostile = warmth < 196.15 || warmth > 473.15;\n	let hot = warmth >= 443.65; let chilly = warmth <= 204.65;\n	let code = select(code0, min(code0, 1), size <= 1);\n	if (code <= 1) { a.air = code; }\n	else if (code < 10 && !hostile) { a.air = 2; a.thick = AIR_THICK[code - 2]; tainted = ((0xA5u >> u32(code - 2)) & 1u) == 1u; }\n	else if (code <= 10) {\n		var roll = two(r);\n		if (size >= 2 && size <= 4) { roll -= 2; }\n		if (hot) { roll -= 2; }\n		if (chilly) { roll += 2; }\n		if (t == 10) { roll += 4; }\n		let row = clamp(roll, 2, 14) - 2;\n		a.air = 3; a.thick = EXO_THICK[row]; tainted = ((0x16A5u >> u32(row)) & 1u) == 1u; caustic = roll == 12;\n	} else if (code <= 12) {\n		let insidious = code == 12;\n		var roll = two(r) + select(0, 2, insidious);\n		if (size <= 4) { roll -= 3; }\n		if (size >= 8) { roll += 2; }\n		if (hot) { roll += 4; }\n		if (chilly) { roll -= 2; }\n		if (t == 10) { roll += 4; }\n		a.air = select(4, 5, insidious);\n		a.thick = 1 + select(0, 1, roll > 3) + select(0, 1, roll > 5) + select(0, 1, roll > 7) + select(0, 1, roll > 10);\n	} else if (code == 13) {\n		let shallow = select(1.0, 0.0, t == 13);\n		var roll = rnd(r) * (1.5 + shallow * 1.75);\n		a.thick = 8;\n		roll -= shallow;\n		if (roll <= 0.0) { a.thick = 1; }\n		else {\n			roll -= 1.0; if (roll <= 0.0) { a.thick = 5; }\n			else { roll -= 0.5; if (roll <= 0.0) { a.thick = 6; } else { roll -= shallow / 2.0; if (roll <= 0.0) { a.thick = 7; } } }\n		}\n		if (a.thick >= 7) { a.air = 6; }\n		else {\n			a.air = 3;\n			if (!hostile && rnd(r) >= 1.0 / 6.0) { a.air = 2; }\n			strange = a.thick == 6;\n		}\n	} else if (code == 15) { a.air = 3; a.thick = 6; strange = true; }\n	else { a.air = 6; a.thick = 8; }\n	if (strange) {\n		let layered = gravity > 1.2; let wet = liquid >= 5; let steamy = wet && t != 13;\n		let total = 4 + select(0, 1, layered) + select(0, 1, wet) + select(0, 1, steamy);\n		var roll = rnd(r) * f32(total);\n		a.odd = 7;\n		for (var i = 1; i < 8; i++) {\n			if ((i == 2 && !layered) || (i == 6 && !wet) || (i == 4 && !steamy)) { continue; }\n			roll -= 1.0;\n			if (roll <= 0.0) { a.odd = i; break; }\n		}\n	}\n	if (caustic) { a.haz = 132u; }\n	else if (tainted) {\n		let breathable = a.air == 2;\n		let lifeless = a.air == 6 || sun.age < 0.1;\n		let mild = breathable && a.thick >= 2 && a.thick <= 4;\n		let shift = select(select(0, 2, breathable && a.thick == 4), -2, breathable && a.thick == 2);\n		for (var i = 0; i < 3; i++) {\n			let roll = two(r) + shift;\n			let oxygen = mild && i == 0;\n			if (roll <= 2) { a.haz |= select(4u, 1u, oxygen); }\n			else if (roll >= 12) { a.haz |= select(4u, 2u, oxygen); }\n			else if (roll == 3 || roll == 11) { a.haz |= 8u; }\n			else if (roll == 4 || roll == 9) { a.haz |= select(16u, 4u, lifeless); }\n			else if (roll == 6 || roll == 10) { a.haz |= 32u; }\n			else { a.haz |= select(4u, 64u, roll == 8); }\n			if (roll != 10) { break; }\n		}\n	}\n	if (sun.irradiated && a.air > 1) { a.haz |= 8u; }\n	var lo = MIN_BAR[a.thick]; var hi = MAX_BAR[a.thick];\n	if (a.air == 1) { lo = 0.001; hi = 0.09; }\n	else if (a.odd == 4) { lo = 2.5; hi = 5.0; }\n	else if (t == 13 && (a.thick == 3 || a.thick == 6)) { lo = 1.0; }\n	a.pressure = uni(r, lo, hi);\n	return a;\n}\n\nfn youthCode(r: ptr<function, u32>, size: i32) -> i32 {\n	if (size < 2) { return 0; }\n	let rolled = two(r) - 7 + size + select(2, 4, sun.protostar);\n	if (rolled >= 16) { return 17; }\n	if (rolled >= 13) { return 15; }\n	if (rolled >= select(8, 6, sun.protostar)) { return 12; }\n	return select(max(0, rolled), 10, rolled >= 2);\n}\n\nfn form(r: ptr<function, u32>, w: ptr<function, World>, t: i32, axis: f32, chlorinated: bool, home: bool, envelope: f32) {\n	let warmth = kelvinAt(sun.lum, axis);\n	let size = (*w).size;\n	let m = rollMakeup(r, t, size, zoneOf(sun.lum, axis), chlorinated, home);\n	var liquid = m.liquid;\n	if (liquid < 10) { liquid = max(0, liquid - select(select(0, 2, warmth > 303.15), 6, warmth > 353.15)); }\n	let gravity = gravityOf((*w).mass, (*w).diameter);\n	var a: Air;\n	var code = m.code;\n	if (isYoung() && (*w).kind != 4) { code = youthCode(r, size); }\n	for (var i = 0; i < 2; i++) {\n		a = rollAir(r, code, t, size, gravity, liquid, warmth);\n		if (envelope >= 0.0 || (*w).material != 7 || a.air != 2) { break; }\n		code = 10;\n	}\n	if (envelope >= 0.0) { a = Air(6, 8, 0, 0u, envelope); }\n	var water = select(0.0, 1.0, liquid == 11);\n	if (liquid <= 10) { let part = f32(liquid) / 10.0; water = uni(r, max(0.0, part - 0.05), min(1.0, part + 0.05)); }\n	let ground = f32(two(r)); let sky = f32(two(r));\n	var albedo = (ground - 2.0) * 0.02 + 0.04;\n	if (m.crust == 2) { albedo = 0.05 * ground + 0.05; } else if (m.crust == 1) { albedo = (ground - 3.0) * 0.05 + 0.2; }\n	if (a.air <= 1 || a.thick == 1) { albedo += (sky - 3.0) * 0.01; }\n	else if (a.thick == 5) { albedo += sky * 0.03; }\n	else { albedo += select((sky - 2.0) * 0.05, sky * 0.01, a.air == 2); }\n	if (liquid >= 6) { albedo += f32(two(r) - 4) * 0.03; } else if (liquid >= 2) { albedo += f32(two(r) - 2) * 0.02; }\n	albedo = clamp(albedo, 0.02, 0.98);\n	var green: f32;\n	let blanket = sqrt(a.pressure) / 2.0;\n	if ((*w).kind == 4) { green = uni(r, 1.5, 2.0); }\n	else if (a.air < 1) { green = blanket; }\n	else if (a.air == 3 || a.thick == 6) { green = blanket * max(f32(d6(r) - 1), 0.5); }\n	else {\n		var die = 6;\n		if (a.air > 2) { die = d6(r); }\n		if (die > 5) { die = two(r); die += d6(r); }\n		green = select(blanket * f32(die), blanket + f32(die) * 0.01, a.air <= 2);\n	}\n	(*w).air = a.air; (*w).thick = a.thick; (*w).odd = a.odd; (*w).haz = a.haz; (*w).pressure = a.pressure;\n	(*w).chem = m.chem; (*w).liquid = liquid; (*w).water = water; (*w).albedo = albedo; (*w).green = green;\n}\n\nstruct Orbit { axis: f32, ecc: f32, years: f32, scorched: bool, inside: f32 }\nfn fourth(x: f32) -> f32 { let s = x * x; return s * s; }\nfn warm(w: World, o: Orbit, molten: bool) -> vec3f {\n	let lean = sin(min(w.tilt, 180.0 - w.tilt) * 0.017453293);\n	var seasons = lean;\n	if (o.years < 0.1) { seasons = lean / 2.0; }\n	else if (o.years > 2.0) { seasons = lean + min(0.25, o.years / 100.0); }\n	seasons = min(1.0, seasons);\n	let nights = select(sqrt(w.day) / 50.0, 1.0, w.lock == 2 || w.day >= 2500.0);\n	let land = f32(10 - min(10, w.liquid)) / 20.0;\n	let change = min(0.99, min(1.0, seasons + nights + land) / (1.0 + w.pressure));\n	let kept = sun.lum * (1.0 - w.albedo) * (1.0 + w.green);\n	var surface = vec3f(sqrt(sqrt(53.1441 + fourth(o.inside))));\n	if (kept > 0.0) {\n		let sunlit = 6059221281.0 * kept * vec3f(1.0, 1.0 + change, 1.0 - change);\n		let axes = o.axis * vec3f(1.0, 1.0 - o.ecc, 1.0 + o.ecc);\n		surface = sqrt(sqrt(sunlit / (axes * axes) + fourth(o.inside)));\n	}\n	return select(surface, max(surface, vec3f(1500.0)), molten);\n}\n\nfn vary(r: ptr<function, u32>, weight: f32) -> f32 { return weight * exp(uni(r, -0.7, 0.7)); }\nfn unfrozen(bars: ptr<function, array<f32, GASES>>, kelvin: f32) -> f32 {\n	var sum = 0.0;\n	for (var g = 0; g < GASES; g++) { sum += min((*bars)[g], exp(STEEP[g] * (1.0 - BOILS[g] / kelvin))); }\n	return sum;\n}\nfn freezeOut(w: ptr<function, World>, o: Orbit, warmth0: vec3f) -> vec3f {\n	let air = (*w).air;\n	let kelvin = warmth0.x;\n	if (air == 0 || air == 6 || kelvin > 200.0) { return warmth0; }\n	var rng = create(seedOf((*w).mass, (*w).diameter));\n	let pressure = (*w).pressure; let green = (*w).green; let haz = (*w).haz;\n	var v: array<f32, GASES>;\n	let harsh = air == 4 || air == 5;\n	let blanket = green / (sqrt(pressure) / 2.0);\n	let washed = select(1.0, 1.0 - 0.8 * (*w).water, (*w).chem == 1 && (*w).liquid <= 11);\n	let choked = (*w).typ == 10;\n	let young = sun.age < 0.1;\n	v[6] = vary(&rng, select(1.0, 0.04, choked));\n	v[12] = vary(&rng, select(select(0.25 * blanket * blanket * washed, 4.0, air == 1), 1.0, choked));\n	v[11] = vary(&rng, select(0.015, 0.001, choked));\n	v[8] = vary(&rng, 0.002);\n	v[5] = vary(&rng, 0.0005);\n	v[0] = vary(&rng, select(0.05, 2.0, young));\n	v[1] = vary(&rng, select(0.02, 0.3, young));\n	v[7] = vary(&rng, select(0.002, 0.02, kelvin < 150.0));\n	v[2] = vary(&rng, select(0.0005, 0.03, kelvin < 200.0));\n	if (harsh) { v[3] = vary(&rng, 0.1); }\n	v[14] = vary(&rng, select(0.001, 0.03, harsh));\n	v[10] = vary(&rng, select(0.0001, 0.01, harsh));\n	if ((*w).chem == 4) { v[14] += vary(&rng, 0.08); v[9] += vary(&rng, 0.05); }\n	if ((*w).chem == 5) { v[15] += vary(&rng, 0.12); v[10] += vary(&rng, 0.04); }\n	if ((*w).material == 7) { v[12] *= 0.3; v[2] += vary(&rng, 0.3); v[7] += vary(&rng, 0.1); }\n	if ((*w).liquid == 12) { v[4] = vary(&rng, select(0.5, 0.02, air == 1)); v[14] += vary(&rng, 0.2); v[13] = vary(&rng, 0.3); }\n	var oxygen = 0.0;\n	if (air == 2) {\n		var bar = 0.07;\n		if ((haz & 1u) == 0u) { if ((haz & 2u) != 0u) { bar = 0.5; } else { bar = 0.1 + 0.2 * rnd(&rng); } }\n		oxygen = min(0.35, bar / pressure);\n	}\n	if ((haz & 4u) != 0u) { v[7] += vary(&rng, 0.01); }\n	if ((haz & 64u) != 0u) { v[14] += vary(&rng, 0.02); }\n	if (air != 2) {\n		let insidious = air == 5;\n		v[16] = vary(&rng, select(select(0.0, 0.002, insidious), 0.01, (*w).material == 7));\n		v[17] = vary(&rng, select(0.0, 0.004, insidious));\n		v[18] = vary(&rng, 0.0);\n		v[19] = v[2] * vary(&rng, 0.1) * select(0.0, 1.0, kelvin < 200.0);\n		v[20] = vary(&rng, select(0.0, 0.8, (*w).liquid == 12));\n	}\n	let escape = 11.19 * sqrt((*w).mass / ((*w).diameter / 12742.0));\n	let bare = kelvinAt(sun.lum, o.axis);\n	var total = 0.0;\n	for (var g = 0; g < GASES; g++) {\n		let ratio = escape / (0.158 * sqrt(2.0 * bare / MOLAR[g]));\n		v[g] *= 1.0 / (1.0 + exp((6.0 - ratio) * 3.0));\n		total += v[g];\n	}\n	for (var g = 0; g < GASES; g++) { v[g] = v[g] / total * (1.0 - oxygen) * pressure; }\n	v[8] += oxygen * pressure;\n	var left = pressure;\n	var warmth = warmth0;\n	var later = unfrozen(&v, kelvin);\n	if (later > pressure * 0.1) { return warmth0; }\n	while (later < left * 0.99) {\n		left = later;\n		(*w).pressure = left;\n		(*w).green = green * sqrt(left / pressure);\n		warmth = warm(*w, o, false);\n		later = unfrozen(&v, warmth.x);\n	}\n	(*w).odd = 0;\n	if (left < 0.1) { (*w).air = select(1, 0, left < 0.001); (*w).thick = 0; (*w).haz = 0u; }\n	else {\n		if (air == 2) { (*w).air = 3; }\n		(*w).haz = haz & ~3u;\n		(*w).thick = 1 + select(0, 1, left >= 0.43) + select(0, 1, left >= 0.7) + select(0, 1, left >= 1.5) + select(0, 1, left >= 2.5);\n	}\n	return warmth;\n}\nfn boiling(chem: i32, pressure: f32) -> f32 {\n	var freezing = 273.15; var boils = 373.15; var shift = 2.045e-4; var critical = 647.1;\n	if (chem == 2) { freezing = 195.4; boils = 239.8; shift = 3.561e-4; critical = 405.4; }\n	if (chem == 3) { freezing = 90.7; boils = 111.7; shift = 1.015e-3; critical = 190.6; }\n	let inverse = 1.0 / boils - shift * log(pressure);\n	return max(freezing, min(critical, select(BIG, 1.0 / inverse, inverse > 0.0)));\n}\nconst BREATHED = array<i32, 9>(0, -3, -2, 0, 2, 2, -5, 0, 0);\nconst AIRED = array<i32, 7>(-6, -4, 0, -3, -5, -6, -5);\nconst WETTED = array<i32, 14>(-4, -2, -2, -2, 0, 0, 1, 1, 1, 2, 2, 2, 0, -4);\nfn settle(r: ptr<function, u32>, world: World, orbit: Orbit, glow: f32) -> World {\n	var w = world;\n	var o = orbit;\n	if (w.kind == 1 && w.heat + w.surge > 1000.0) { w.typ = 3; }\n	var blanket = 1.0;\n	if (sun.lum == 0.0 && w.kind != 4 && w.air == 6) { blanket = max(1.0, 1.47 * pow(w.pressure, 0.26) * pow(gravityOf(w.mass, w.diameter), -0.12)); }\n	o.inside = (w.heat + min(1500.0, w.surge) + glow) * blanket;\n	var warmth = freezeOut(&w, o, warm(w, o, w.liquid == 12));\n	if (warmth.x > 1000.0 && w.liquid != 12 && w.kind != 4) { w.liquid = 12; w.water = 0.0; warmth = warm(w, o, true); if (blanket > 1.0 && w.kind == 2) { w.typ = 10; } }\n	if (w.liquid <= 11) {\n		let before = w.liquid;\n		if (warmth.x > boiling(w.chem, w.pressure)) {\n			var found = false;\n			if (w.chem == 3 && warmth.x <= boiling(2, w.pressure)) { w.chem = 2; found = true; }\n			else if ((w.chem == 3 || w.chem == 2) && warmth.x <= boiling(1, w.pressure)) { w.chem = 1; found = true; }\n			if (!found) { w.liquid = 0; w.water = 0.0; }\n		}\n		if (w.liquid != before) {\n			warmth = warm(w, o, false);\n			if (w.typ == 8 || w.typ == 9) { w.typ = 7; } else if (w.typ == 2) { w.typ = 1; } else if (w.typ == 13) { w.typ = 12; }\n		}\n	}\n	w.kelvin = warmth.x; w.hottest = warmth.y; w.coldest = warmth.z;\n	let k = w.kelvin;\n	let oxygen = w.air == 2 && w.thick != 6;\n	w.luck = two(r) - 2;\n	var life = w.luck;\n	life += select(AIRED[w.air], BREATHED[w.thick], w.air == 2) - i32(w.haz & 1u) + WETTED[w.liquid];\n	life += select(select(select(select(0, -2, sun.age < 4.0), -4, sun.age < 3.0), -8, sun.age < 2.0), -10, sun.age < 1.0);\n	life += select(select(0, 2, k >= 279.0 && k <= 303.0), -4, k < 253.0 || k > 323.0);\n	life += select(0, -2, w.coldest < 253.0) + select(0, -2, w.hottest > 323.0) + select(0, 2, k <= 223.0 && w.liquid > 1 && w.liquid < 10);\n	life = max(0, life);\n	if (life > 10) { life = ri(r, 0, 8); }\n	if (sun.age < 0.1) { life = 0; }\n	if (life == 0 && (w.haz & 19u) != 0u) { life = 1; }\n	var stripped = false;\n	if (oxygen && life == 0) { stripped = rnd(r) <= 0.8; }\n	if (life >= 9 && !(oxygen && w.thick < 5)) { life = ri(r, 2, 8); }\n	if (life >= 10) { if (rnd(r) > 0.8) { life = ri(r, 2, 8); } }\n	if (stripped) { w.air = 3; }\n	w.eco = 0;\n	var remnant = o.scorched;\n	if (!remnant) { remnant = rnd(r) < 0.05; }\n	if (remnant && life > 0) { w.eco = 1; w.life = life; return w; }\n	if (life < 7) { if (rnd(r) < 0.002) { w.life = ri(r, 2, 8); w.eco = 2; return w; } }\n	if (life > 0) {\n		if (!oxygen) { w.eco = 5; }\n		else if (life < 6) { w.eco = 3 + wpick3(r, vec3f(2.0, 1.0, 2.0)); }\n		else { w.eco = 3 + wpick3(r, vec3f(1.0, 2.0, 2.0)); }\n	}\n	w.life = life;\n	return w;\n}\n", layout_default = "const BIG: f32 = 1e30;\nconst HALF_SEED: u32 = 2147483646u;\nconst PRIME: u32 = 2147483647u;\nconst SUN_RADIUS_AU: f32 = 0.0046504011;\nconst AU_KM: f32 = 149600000.0;\nconst EARTHS_PER_SUN: f32 = 332949.0;\nconst NONE: i32 = -1;\nconst SCORCHED: u32 = 1u;\nconst CROWDED: u32 = 2u;\nconst HOME: u32 = 4u;\nconst ROGUE: u32 = 8u;\n\nstruct Star {\n	parent: i32, role: i32, sp: i32, lc: i32,\n	sub: i32, mass: f32, diameter: f32, temperature: f32,\n	lum: f32, age: f32, cleared: f32, axis: f32,\n	ecc: f32, incl: f32, years: f32, spare: f32,\n}\nstruct Region { center: i32, host: i32, inner: f32, outer: f32, mass: f32, lum: f32, incl: f32, spare: f32 }\nstruct System {\n	starCount: i32, regionCount: i32, paired: u32, seed: u32,\n	first: i32, attempt: u32, capital: u32, spare: u32,\n	stars: array<Star, 8>,\n	regions: array<Region, 4>,\n}\nstruct World {\n	kind: i32, typ: i32, size: i32, material: i32,\n	diameter: f32, mass: f32, tilt: f32, day: f32,\n	lock: i32, pull: i32, air: i32, thick: i32,\n	odd: i32, haz: u32, pressure: f32, chem: i32,\n	liquid: i32, water: f32, albedo: f32, green: f32,\n	heat: f32, surge: f32, kelvin: f32, hottest: f32,\n	coldest: f32, life: i32, luck: i32, eco: i32,\n	ecc: f32, incl: f32, far: f32, period: f32,\n}\nstruct Body {\n	world: World,\n	next: i32, leader: i32, system: i32, region: i32,\n	sharedWith: i32, trojan: i32, firstMoon: i32, moonCount: i32,\n	belt: i32, moonRng: u32, climateRng: u32, flags: u32,\n	envelope: f32, age: f32, spare: vec2f,\n}\nstruct Belt { inner: f32, outer: f32, metal: i32, stone: i32, carbon: i32, ice: i32, bulk: i32, richness: i32 }\nstruct Job { count: u32, galaxy: u32, bodies: u32, moons: u32, belts: u32, searching: u32, spare: vec2u }\nstruct Counters { bodies: atomic<u32>, moons: atomic<u32>, belts: atomic<u32>, hosts: atomic<u32>, groups: atomic<u32>, rows: u32, layers: u32, spare: u32, list: array<u32> }\n\n@group(0) @binding(0) var<uniform> job: Job;\n@group(0) @binding(1) var<storage, read_write> asked: array<vec2u>;\n@group(0) @binding(2) var<storage, read_write> systems: array<System>;\n@group(0) @binding(3) var<storage, read_write> bodies: array<Body>;\n@group(0) @binding(4) var<storage, read_write> moons: array<World>;\n@group(0) @binding(5) var<storage, read_write> belts: array<Belt>;\n@group(0) @binding(6) var<storage, read_write> counters: Counters;\n", moons_default = "struct Candidate { size: i32, material: i32, range: i32, diameter: f32, mass: f32, rolled: f32, nearest: f32, at: f32 }\nvar<private> C: array<Candidate, 18>;\nfn rollMoons(r: ptr<function, u32>, cl: ptr<function, u32>, axis: f32, scorched: bool, crowded: bool) {\n	moonCount = 0;\n	if (isForming()) { return; }\n	let size = B.size;\n	var dice = 0; var less = 0;\n	if (size > 16) { dice = 4; less = 6; } else if (size > 15) { dice = 3; less = 7; } else if (size > 9) { dice = 2; less = 6; }\n	else if (size > 2) { dice = 2; less = 8; } else if (size > 0) { dice = 1; less = 5; }\n	var count = 0;\n	for (var i = 0; i < dice; i++) { count += d6(r); }\n	count = max(0, count - less - select(0, dice, crowded));\n	var stable = BIG;\n	if (sun.mass > 0.0) { stable = axis * (1.0 - B.ecc) * AU_KM * cbrt(B.mass / (3.0 * sun.mass * EARTHS_PER_SUN)) / 2.0 / B.diameter; }\n	if (count == 0 || stable <= 2.0) { return; }\n	let span = max(0.25, min(stable - 2.0, 200.0 + f32(count)) / 1.1);\n	let gap = max(0.6, span * 0.03);\n	let dense = density(B.mass, B.diameter);\n	let giant = B.kind == 4;\n	for (var i = 0; i < count; i++) {\n		var wished = 0; var twin = false;\n		let first = d6(r);\n		if (first > 3) {\n			if (first <= 5) { wished = ri(r, 0, 2); }\n			else if (!giant) { wished = size - 1 - d6(r); }\n			else {\n				let roll = d6(r);\n				if (roll <= 3) { wished = d6(r); }\n				else if (roll <= 5) { wished = two(r) - 2; }\n				else {\n					wished = two(r) + 4;\n					if (wished == 16) {\n						if (size == 16) { wished = 15; }\n						else if (size == 18) { if (two(r) == 12) { wished = 17; } }\n					}\n				}\n			}\n			if (!giant && wished == size - 2) {\n				let likeness = two(r);\n				if (likeness == 2) { wished = size - 1; twin = true; }\n				if (likeness == 12) { wished = size; twin = true; }\n			}\n			if (!twin) { wished = select(max(0, wished), 0, wished > size); }\n		}\n		wished = min(wished, largestYet());\n		let largest = B.diameter * uni(r, 0.25, 0.5);\n		let wanted = uni(r, minKm(wished), maxKm(wished));\n		var c: Candidate;\n		c.diameter = min(largest, wanted);\n		if (twin) { c.diameter = select(wanted, B.diameter * B.diameter / wanted, wanted > B.diameter); }\n		c.size = wished;\n		while (c.size > 0 && minKm(c.size) > c.diameter) { c.size--; }\n		let ground = rollGround(r, c.size, axis);\n		c.material = ground.material;\n		c.mass = ground.density * volume(c.diameter);\n		if (twin && c.mass > B.mass) { c.mass = B.mass * B.mass / c.mass; }\n		let roche = cbrt(2.0 * dense / density(c.mass, c.diameter)) / 2.0;\n		let roll = d6(r) + select(0, 1, span < 60.0);\n		var lo = 0.5; var hi = 1.1;\n		if (roll <= 3 || c.diameter > B.diameter * 0.5) { lo = 0.0; hi = 0.16; } else if (roll <= 5) { lo = 0.16; hi = 0.5; }\n		let part = uni(r, lo, hi);\n		c.range = select(select(select(3, 2, part <= 1.0), 1, part <= 0.5), 0, part <= 0.16);\n		c.rolled = 2.0 + span * part;\n		c.nearest = max(roche * 1.2, 2.0 + gap);\n		C[i] = c;\n	}\n	for (var i = 1; i < count; i++) {\n		let held = C[i];\n		var at = i;\n		while (at > 0 && (C[at - 1].range > held.range || (C[at - 1].range == held.range && C[at - 1].nearest > held.nearest))) { C[at] = C[at - 1]; at--; }\n		C[at] = held;\n	}\n	var taken = 2.0;\n	for (var i = 0; i < count; i++) {\n		let c = C[i];\n		let radius = c.diameter / B.diameter / 2.0;\n		var reserved = 0.0;\n		for (var j = i + 1; j < count; j++) { if (C[j].range == c.range) { reserved += C[j].diameter / B.diameter + gap; } }\n		let from_ = select(select(select(1.0, 0.5, c.range == 2), 0.16, c.range == 1), 0.0, c.range == 0);\n		let to_ = select(select(select(1.1, 1.0, c.range == 2), 0.5, c.range == 1), 0.16, c.range == 0);\n		let lo = max(c.nearest, max(2.0 + span * from_, taken + radius + gap));\n		let hi = min(stable, 2.0 + span * to_) - reserved - radius;\n		C[i].at = -1.0;\n		if (hi < lo - 0.001) { continue; }\n		C[i].at = min(max(c.rolled, lo), hi);\n		taken = C[i].at + radius;\n	}\n	let zone = zoneOf(sun.lum, axis);\n	for (var i = 0; i < count; i++) {\n		let c = C[i];\n		if (c.at < 0.0) { continue; }\n		var w: World;\n		w.size = c.size; w.diameter = c.diameter; w.mass = c.mass;\n		w.kind = kindOf(c.size);\n		w.far = c.at * B.diameter;\n		let twin = c.diameter > B.diameter * 0.5;\n		let au = w.far / AU_KM;\n		w.period = sqrt(au * au * au / (select(B.mass, B.mass + c.mass, twin) / EARTHS_PER_SUN)) * 365.25;\n		let close = c.range == 0 || c.at <= 8.0;\n		var t = -1; var mix = -1;\n		if (c.diameter < 400.0) { t = 17; }\n		else if (!scorched && w.kind == 1) {\n			if (close && c.size >= 2) { t = select(4, 5, c.size >= 4); }\n			else if (giant) { mix = 18 + zone; }\n			else if (B.kind == 3) { mix = 15 + zone; }\n		} else if (!scorched && w.kind == 2) {\n			if (close && zone == 0) { t = 7; } else if (close || zone == 2) { mix = 21; }\n		}\n		if (t < 0) { if (mix < 0 && scorched) { t = rollType(r, zone, w.kind, true); } else { t = pick(r, select(mix, w.kind * 3 + zone, mix < 0)); } }\n		w.material = settleMaterial(c.material, c.mass, c.diameter);\n		let dense_ = density(c.mass, c.diameter);\n		let heat = coreHeat(c.size, dense_, 0, true);\n		var tidal = 0.0;\n		var spin: Spin;\n		var shredded = false;\n		for (var turn = 0; turn < 2; turn++) {\n			form(cl, &w, t, axis, false, false, -1.0);\n			if (turn == 1) { break; }\n			let modifier = c.range * 2 - select(0, 6, c.size > 4) + stretch();\n			var ecc = eccentric(r, modifier);\n			let day = rollDay(cl, 3, 0);\n			let tilt = rollTilt(cl);\n			let pull = 6 - select(0, i32(floor(c.at / 20.0)), c.at > 20.0) - select(0, 2, tilt > 90.0) + select(select(select(8, 6, B.mass < 1000.0), 4, B.mass < 100.0), 2, B.mass <= 10.0);\n			spin = settleSpin(cl, gripOf(c.size, ecc, tilt, w.pressure) + pull, w.period * 24.0, 3, day, tilt, twin);\n			if (spin.lock == 3 && ecc > 0.1) { ecc = min(ecc, eccentric(r, modifier)); }\n			if (twin) { ecc = min(ecc, 0.005); }\n			ecc = min(ecc, min(1.0 - 2.0 / c.at, stable / c.at - 1.0));\n			let reach = w.far / 1e6;\n			let earths = c.diameter / 12742.0;\n			let pulling = 10.83 * B.mass * B.mass * earths * earths / (reach * reach * reach * reach * reach * w.period * dense_);\n			for (var tries = 0; tries < 8 && pulling * ecc * ecc > 5000.0; tries++) { ecc = uni(r, 0.0, ecc / 2.0); }\n			tidal = pulling * ecc * ecc;\n			w.ecc = ecc;\n			if (tidal > 5000.0) { shredded = true; break; }\n			let later = mature(r, t, w.kind, zone, tidal, heat, c.size);\n			if (later == t) { break; }\n			t = later;\n		}\n		if (shredded) { continue; }\n		w.typ = t;\n		w.incl = inclination(r);\n		w.tilt = spin.tilt; w.day = spin.day; w.lock = spin.lock; w.pull = spin.pull; w.heat = heat + tidal;\n		M[moonCount] = w;\n		moonCount++;\n	}\n}\n\n\n@compute @workgroup_size(64)\nfn addMoons(@builtin(global_invocation_id) id: vec3u) {\n	if (id.x >= atomicLoad(&counters.hosts)) { return; }\n	let at = counters.list[id.x];\n	let body = bodies[at];\n	useBody(body);\n	var r = body.moonRng;\n	var climates = body.climateRng;\n	rollMoons(&r, &climates, B.far, (body.flags & SCORCHED) != 0u, (body.flags & CROWDED) != 0u);\n	bodies[at].climateRng = climates;\n	if (moonCount == 0) { return; }\n	let first = atomicAdd(&counters.moons, u32(moonCount));\n	bodies[at].firstMoon = i32(first);\n	bodies[at].moonCount = moonCount;\n	if (first + u32(moonCount) > job.moons) { return; }\n	for (var m = 0u; m < u32(moonCount); m++) { moons[first + m] = M[m]; }\n}\n", pairs_default = "var<private> S: array<Star, 8>;\nvar<private> starCount: i32;\nfn epistellarOf(star: i32) -> i32 {\n	for (var o = 1; o < starCount; o++) { if (S[o].parent == star && S[o].role == 1) { return o; } }\n	return -1;\n}\nfn pairMass(star: i32) -> f32 { let c = epistellarOf(star); if (c < 0) { return S[star].mass; } return S[star].mass + S[c].mass; }\nfn pairLum(star: i32) -> f32 { let c = epistellarOf(star); if (c < 0) { return S[star].lum; } return S[star].lum + S[c].lum; }\nfn isPaired() -> bool {\n	if (starCount < 2 || starCount > 3 || S[1].role != 1) { return false; }\n	return starCount == 2 || S[2].parent == 0;\n}\n", places_default = "var<private> G: array<Region, 4>;\nvar<private> regionCount: i32;\nvar<private> paired: bool;\nvar<private> around: i32;\n\nstruct Slot { number: f32, spread: f32, kind: i32, anomaly: i32, trojans: i32 }\nvar<private> L: array<Slot, 32>;\nvar<private> slotCount: i32;\nvar<private> home: i32;\nvar<private> bandFrom: array<f32, 7>;\nvar<private> bandTo: array<f32, 7>;\nvar<private> bandCount: i32;\nvar<private> me: i32;\nvar<private> last: i32;\nvar<private> searching: bool;\n\nfn aroundOf(h0: u32) -> u32 {\n	var h = h0;\n	if (paired) {\n		if (around < 0) { h = ch(ch(ch(ch(ch(ch(ch(h, 98u), 105u), 110u), 97u), 114u), 121u), 58u); return ch(h, 48u); }\n		h = ch(ch(ch(ch(ch(h, 115u), 116u), 97u), 114u), 58u);\n	}\n	return dig(h, u32(around));\n}\nfn regionStream(h: u32) -> u32 { return create(done(aroundOf(ch(sd(h), 58u)))); }\nfn slotStream(h: u32, slot: i32) -> u32 { return regionStream(ch(dig(h, u32(slot)), 58u)); }\nconst GIANTS = array<i32, 14>(1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 6);\nconst BELTS = array<i32, 13>(1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3);\nfn rollCounts() -> vec3i {\n	var r = systemStream(H(\"world-type-counts:\"));\n	let sp = S[0].sp;\n	let dead = sp >= 10;\n	var remnants = 0; var neutron = false; var hole = false;\n	for (var s = 0; s < starCount; s++) { if (S[s].sp >= 10) { remnants++; } neutron = neutron || S[s].sp == 11; hole = hole || S[s].sp == 12; }\n	if (dead) {\n		let roll = two(&r);\n		let modifier = select(0, -2, remnants >= 2) + select(0, -2, neutron) + select(0, -4, hole);\n		if (!(roll == 12 || roll + modifier >= 8)) { return vec3i(0); }\n	}\n	let protostar = S[0].age < 0.01 && S[0].mass < 8.0;\n	let primordial = S[0].age < 0.1 && !protostar;\n	var giants = 0;\n	if (two(&r) < select(10, 6, dead)) {\n		var roll = two(&r) - remnants;\n		if (starCount == 1 && S[0].lc == 5) { roll += 1; }\n		if (dead || (sp >= 7 && sp <= 9)) { roll -= 2; }\n		if (starCount >= 4) { roll -= 1; }\n		giants = GIANTS[clamp(roll, 0, 13)];\n	}\n	var belts = 0;\n	if (two(&r) >= select(8, 6, dead) - select(0, 4, primordial)) {\n		var roll = two(&r) + remnants;\n		if (giants > 0) { roll += 1; }\n		if (protostar) { roll += 3; }\n		if (primordial) { roll += 2; }\n		if (dead) { roll += 1; }\n		if (starCount >= 2) { roll += 1; }\n		belts = BELTS[clamp(roll, 0, 12)];\n	}\n	var base = d6(&r);\n	if (!dead) { base += d6(&r); }\n	base -= 2 + remnants;\n	let extra = d3(&r);\n	return vec3i(giants, belts, select(base + extra - 1, extra + 2, base < 3));\n}\n\nconst LUM_MOD = array<i32, 10>(3, 3, 3, 2, 1, 0, -1, 0, 0, 0);\nfn rollBands(star: i32) {\n	bandCount = 0;\n	if (paired) { return; }\n	var order: array<i32, 8>; var n = 0;\n	for (var o = 0; o < starCount; o++) {\n		if (S[o].parent != star) { continue; }\n		let near = S[o].axis * (1.0 - S[o].ecc);\n		var at = n;\n		while (at > 0 && S[order[at - 1]].axis * (1.0 - S[order[at - 1]].ecc) > near) { order[at] = order[at - 1]; at--; }\n		order[at] = o; n++;\n	}\n	for (var i = 0; i < n; i++) {\n		let o = order[i];\n		let near = S[o].axis * (1.0 - S[o].ecc);\n		let far = S[o].axis * (1.0 + S[o].ecc);\n		if (bandCount > 0 && near <= bandTo[bandCount - 1] * 1.02) { bandTo[bandCount - 1] = max(bandTo[bandCount - 1], far); }\n		else { bandFrom[bandCount] = near; bandTo[bandCount] = far; bandCount++; }\n	}\n}\nfn walk(r: ptr<function, u32>, first: i32, steps: i32, start: f32, spread0: f32, direction: f32, limit: f32) {\n	if (steps <= 0) { return; }\n	var shrink = 1.0;\n	for (var attempt = 0; attempt < 6; attempt++) {\n		var spread = spread0 * shrink;\n		shrink *= 0.7;\n		var number = start;\n		var fits = true;\n		for (var s = first; s < first + steps; s++) {\n			number += direction * (spread + (f32(two(r) - 7) / 10.0) * spread);\n			for (var z = 0; z < bandCount; z++) {\n				let from_ = numberOf(bandFrom[z]); let to = numberOf(bandTo[z]);\n				if (number <= from_ || number >= to) { continue; }\n				number = select(from_, to, direction > 0.0);\n				spread += to - from_;\n			}\n			if (direction * (number - limit) > 0.00002) { fits = false; break; }\n			L[s].number = number; L[s].spread = spread;\n		}\n		if (fits) { return; }\n	}\n	let even = abs(limit - start) / f32(steps + 1);\n	for (var s = 0; s < steps; s++) { L[first + s].number = start + direction * even * f32(s + 1); L[first + s].spread = even; }\n}\nfn rollSlots(region: i32, giants: i32, belts: i32, rocky: i32, anomalies: vec3i, capital: bool) {\n	let g = G[region];\n	let filled = giants + belts + rocky;\n	var empty = 0;\n	if (filled > 1) { var e = regionStream(H(\"empty-orbits:\")); empty = max(0, two(&e) - 9); }\n	let total = filled + empty;\n	slotCount = total;\n	for (var s = 0; s < 32; s++) { L[s] = Slot(0.0, 0.0, 0, 0, 0); }\n	let low = numberOf(g.inner); let high = numberOf(g.outer);\n	rollBands(g.host);\n	var r = regionStream(H(\"orbit-placement:\"));\n	var skip = -1;\n	if (total > 0) {\n		var modifier = -4 - (starCount - 1) + LUM_MOD[S[g.host].lc];\n		modifier += select(0, 1, total >= 6) + select(0, 1, total >= 10) + select(0, 1, total >= 13) + select(0, 1, total >= 16) + select(0, 1, total >= 18) + select(0, 1, total >= 21);\n		if (epistellarOf(g.host) >= 0) { modifier -= 2; }\n		if (S[g.host].sp >= 10) { modifier -= 2; }\n		var b = regionStream(H(\"baseline-number:\"));\n		var index = two(&b) + modifier;\n		if (capital) { index = clamp(index, 1, total); }\n		var o = regionStream(H(\"baseline-orbit:\"));\n		let habitable = numberOf(sqrt(g.lum));\n		let roll = f32(two(&o));\n		var number: f32;\n		let fi = f32(index); let ft = f32(total);\n		if (index >= 1 && index <= total) { number = habitable + (roll - 7.0) / select(100.0, 10.0, habitable >= 1.0); }\n		else if (index < 1) { number = select(low - fi / 10.0 + (roll - 2.0) / 100.0, habitable - fi + ft + (roll - 2.0) / 10.0, low >= 1.0); }\n		else {\n			let outside = habitable - fi + ft;\n			number = select(habitable + (ft - fi) / 10.0 + (roll - 7.0) / 50.0, outside + (roll - 7.0) / 5.0, outside >= 1.0);\n			if (number < 0.0) { number = max(habitable - 0.1, low + ft / 100.0); }\n		}\n		if (!(number >= low && number <= high)) {\n			let inset = abs(f32(two(&o) - 7)) / 10.0;\n			number = select(max(low, high - inset), min(high, low + inset), number < low);\n		}\n		let inside = index >= 1 && index <= total;\n		let inward = (number - low) / f32(max(index, 1));\n		for (var part = 0; part < 2; part++) {\n			if (!inside) {\n				if (part == 1) { break; }\n				if (index < 1) { walk(&r, 0, total, number, (high - number) / (ft + 1.0), 1.0, high); }\n				else { walk(&r, 0, total, low, (number - low) / (ft + 1.0), 1.0, number); }\n			} else if (part == 0) {\n				walk(&r, 0, index - 1, number, inward, -1.0, low);\n				L[index - 1].number = number; L[index - 1].spread = inward;\n			} else { walk(&r, index, total - index, number, min(inward, (high - number) / max(1.0, ft - fi)), 1.0, high); }\n		}\n		if (inside) { skip = index - 1; }\n	}\n	home = select(NONE, skip, capital);\n	for (var i = 0; i < 3; i++) {\n		let anomaly = anomalies[i];\n		if (anomaly == 0 || anomaly == 5) { continue; }\n		var number = min(high, max(low, 10.0));\n		for (var attempt = 0; attempt < 12; attempt++) {\n			let t = two(&r) - 2;\n			let n = f32(t) + f32(ri(&r, 0, 10)) / 10.0;\n			if (n >= low && n <= high) { number = n; break; }\n		}\n		var nearest = 0;\n		for (var s = 1; s < total; s++) { if (abs(L[s].number - number) < abs(L[nearest].number - number)) { nearest = s; } }\n		L[slotCount].number = number;\n		L[slotCount].spread = select(L[nearest].spread, 0.0, total == 0);\n		L[slotCount].anomaly = anomaly;\n		slotCount++;\n	}\n	for (var i = 0; i < 3; i++) { if (anomalies[i] == 5 && total > 0) { L[ri(&r, 0, total - 1)].trojans++; } }\n	for (var k = 1; k < 4; k++) {\n		var open = 0u; var left = 0;\n		for (var s = 0; s < total; s++) {\n			if (s != home && L[s].kind == 0 && (k != 1 || (s != skip && L[s].trojans == 0))) { open |= 1u << u32(s); left++; }\n		}\n		let wanted = select(select(belts, giants, k == 2), empty, k == 1);\n		for (var given = 0; given < wanted && left > 0; given++) {\n			var at = ri(&r, 0, left - 1);\n			var bits = open;\n			while (at > 0) { bits &= bits - 1u; at--; }\n			let s = countTrailingZeros(bits);\n			open &= ~(1u << s);\n			left--;\n			L[s].kind = k;\n		}\n	}\n	var mark = home;\n	for (var s = 1; s < slotCount; s++) {\n		let held = L[s];\n		var at = s;\n		while (at > 0 && L[at - 1].number > held.number) { L[at] = L[at - 1]; if (mark == at - 1) { mark = at; } at--; }\n		L[at] = held;\n		if (home == s) { mark = at; }\n	}\n	home = mark;\n}\n\nconst METAL_BASE = array<i32, 13>(60, 50, 40, 25, 15, 5, 0, 5, 5, 0, 0, 0, 0);\nconst METAL_DIE = array<f32, 13>(5, 5, 5, 5, 5, 5, 5, 2, 1, 1, 1, 0.5, 0);\nconst STONE_BASE = array<i32, 13>(0, 5, 15, 30, 35, 40, 40, 35, 30, 15, 5, 5, 0);\nconst STONE_DIE = array<f32, 13>(5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 2, 1);\nconst CARBON_BASE = array<i32, 13>(0, 0, 0, 0, 5, 5, 0, 10, 20, 40, 50, 60, 70);\nconst CARBON_DIE = array<f32, 13>(0, 0.5, 1, 1, 1, 2, 5, 5, 5, 5, 5, 5, 5);\nfn addBelt(r: ptr<function, u32>, g: Region, slot: i32, axis: f32) -> i32 {\n	let scale = select(1.0, 2.0, sun.primordial || isForming());\n	let number = numberOf(axis);\n	let beyond = number - numberOf(sqrt(g.lum));\n	let row = clamp(two(r) + select(select(0, 4, beyond > 2.00002), -4, beyond < -0.00002), 0, 12);\n	var metal = METAL_BASE[row] + i32(ceil(f32(d6(r)) * METAL_DIE[row]));\n	var stone = STONE_BASE[row] + i32(ceil(f32(d6(r)) * STONE_DIE[row]));\n	var carbon = CARBON_BASE[row] + i32(ceil(f32(d6(r)) * CARBON_DIE[row]));\n	let excess = max(0, metal + stone + carbon - 100);\n	stone -= max(0, excess - metal);\n	metal = max(0, metal - excess);\n	let bulk = max(1, two(r) - i32(floor(sun.age / 2.0)) + carbon / 10);\n	var modifier = select(0, 3, slot == slotCount - 1);\n	if ((slot > 0 && L[max(slot - 1, 0)].kind == 2) || (slot < slotCount - 1 && L[min(slot + 1, 31)].kind == 2)) { modifier -= 1; }\n	var spread = L[slot].spread;\n	if (spread == 0.0) { spread = f32(two(r)) / 10.0; }\n	let half_ = spread * f32(two(r) + modifier) * scale / 20.0;\n	let inner = max(g.inner, max(axis * (1.0 - 0.25 * scale), axisOf(number - half_)));\n	let outer = min(g.outer, min(axis * (1.0 + 0.25 * scale), axisOf(number + half_)));\n	let richness = clamp(two(r) - 7 + bulk + metal / 10 - (carbon + 9) / 10, 2, 12);\n	var ice = 0;\n	let kelvin = kelvinAt(g.lum, axis);\n	if (kelvin < 170.0) {\n		let light = 100 - metal - stone;\n		ice = i32(floor(f32(light) * (0.6 + 0.35 * min(1.0, (170.0 - kelvin) / 90.0)) + 0.5));\n		carbon = min(carbon, light - ice);\n	}\n	let at = atomicAdd(&counters.belts, 1u);\n	if (at < job.belts) { belts[at] = Belt(inner, outer, metal, stone, carbon, ice, bulk, richness); }\n	return i32(at);\n}\nfn addBody(body: Body) -> i32 {\n	let at = atomicAdd(&counters.bodies, 1u);\n	if (at >= job.bodies) { return i32(at); }\n	bodies[at] = body;\n	bodies[at].system = me;\n	bodies[at].next = NONE;\n	if (last == NONE) { systems[me].first = i32(at); } else { bodies[min(u32(last), job.bodies - 1u)].next = i32(at); }\n	last = i32(at);\n	return i32(at);\n}\nfn addHost(body: Body) -> i32 {\n	let at = addBody(body);\n	if (u32(at) >= job.bodies) { return at; }\n	bodies[at].leader = at;\n	if (body.world.kind == 0 || (searching && (body.flags & HOME) == 0u)) { return at; }\n	let host = atomicAdd(&counters.hosts, 1u);\n	counters.list[host] = u32(at);\n	atomicMax(&counters.groups, host / 64u + 1u);\n	return at;\n}\nfn bodyAt(region: i32, k: i32, size: i32, planet: Planet, axis: f32) -> Body {\n	var b = Body();\n	b.world.kind = k; b.world.typ = planet.typ; b.world.size = size; b.world.material = planet.material;\n	b.world.diameter = planet.diameter; b.world.mass = planet.mass; b.world.far = axis;\n	b.world.period = sqrt(axis * axis * axis / G[region].mass);\n	b.world.incl = G[region].incl;\n	b.region = region; b.sharedWith = NONE; b.belt = NONE; b.leader = NONE; b.age = sun.age; b.envelope = -1.0;\n	return b;\n}\nfn steer(r: ptr<function, u32>, b: ptr<function, Body>, host: Star, anomaly: i32, extra: i32) {\n	let bend = select(select(0, 5, anomaly == 2), 2, anomaly == 1 || anomaly == 3 || anomaly == 4);\n	(*b).world.ecc = min(eccentric(r, bend + extra), max(0.0, 1.0 - host.diameter * SUN_RADIUS_AU / (*b).world.far));\n	if (anomaly >= 3) {\n		let tens = f32(d6(r) + 2) * 10.0;\n		(*b).world.incl = tens + f32(ri(r, 0, 9)) + select(0.0, 90.0, anomaly == 4);\n	} else { (*b).world.incl = inclination(r); }\n}\nstruct Growth { kind: i32, size: i32, chunks: i32 }\nfn grow(k: i32, size: i32) -> Growth {\n	if (k == 0) { return Growth(0, NONE, 0); }\n	if (isForming()) {\n		if (k != 4 || size == 16) { return Growth(0, NONE, 0); }\n		return Growth(4, select(16, 18, size == 18), 0);\n	}\n	let cap = largestYet();\n	if (k == 4 || size <= cap) { return Growth(k, size, 0); }\n	return Growth(kindOf(cap), cap, size - cap);\n}\nfn fill(region: i32) {\n	let g = G[region];\n	let host = S[g.host];\n	sun = shineOf(host, g.lum, g.mass);\n	var r = regionStream(H(\"bodies:\"));\n	var scorchedLeft = 0;\n	if (host.lc == 3 || host.sp == 10) { scorchedLeft = ri(&r, 1, 3); }\n	var before = vec2f(0.0);\n	var floor_ = 0.0;\n	var first = true;\n	for (var slot = 0; slot < slotCount; slot++) {\n		let l = L[slot];\n		if (l.kind == 1) { continue; }\n		var axis = axisOf(l.number);\n		let zone = zoneOf(g.lum, axis);\n		let isHome = slot == home;\n		var k = select(4, 0, l.kind == 3);\n		if (isHome) { k = 2; } else if (l.kind == 0) { k = rockyKind(&r, zone); }\n		var size = NONE;\n		if (k == 0) { _ = next(&r); } else if (isHome) { size = ri(&r, 7, 9); } else { size = rollSize(&r, k); }\n		let grown = grow(k, size);\n		k = grown.kind; size = grown.size;\n		var t = select(NONE, 9, isHome);\n		if (first && zone == 0 && k == 1) {\n			if (rnd(&r) <= 0.2) {\n				let kelvin = 279.0 / uni(&r, 1000.0, 2000.0);\n				let hot = sqrt(g.lum) * kelvin * kelvin;\n				if (hot > g.inner) { axis = hot; t = 3; }\n			}\n		}\n		first = false;\n		let burned = scorchedLeft > 0;\n		scorchedLeft--;\n		let physical = slotStream(H(\"physical:\"), slot);\n		var planet: Planet;\n		var open = true;\n		for (var turn = 0; turn < 2; turn++) {\n			var p = physical;\n			planet = rollPlanet(&p, k, size, t, burned, axis);\n			let half_ = 3.75 * cbrt((before.y + planet.mass) / (3.0 * g.mass * EARTHS_PER_SUN));\n			var clear = max(axis, floor_);\n			if (half_ >= 1.0) { clear = BIG; } else { clear = max(clear, before.x * (1.0 + half_) / (1.0 - half_)); }\n			for (var b = 0; b < bandCount; b++) { if (clear >= bandFrom[b] && clear <= bandTo[b]) { clear = bandTo[b] * 1.02; } }\n			if (turn == 1) { if (clear > axis * 1.000001) { open = false; } }\n			else { axis = clear; if (axis < g.inner * 0.99999 || axis > g.outer * 1.00001) { open = false; break; } }\n		}\n		if (!open) { continue; }\n		floor_ = axis;\n		var body = bodyAt(region, k, size, planet, axis);\n		if (k == 0) {\n			body.belt = addBelt(&r, g, slot, axis);\n			_ = addHost(body);\n			continue;\n		}\n		before = vec2f(axis, planet.mass);\n		if (!paired) { steer(&r, &body, host, l.anomaly, stretch()); }\n		let n = numberOf(axis);\n		var crowded = axis < 0.4 || (g.outer < 78700.0 && abs(n - numberOf(g.outer)) <= l.spread);\n		for (var b = 0; b < bandCount; b++) { crowded = crowded || abs(n - numberOf(bandFrom[b])) <= l.spread || abs(n - numberOf(bandTo[b])) <= l.spread; }\n		body.moonRng = slotStream(H(\"moons:\"), slot);\n		body.climateRng = slotStream(H(\"climate:\"), slot);\n		body.flags = select(0u, SCORCHED, burned) | select(0u, CROWDED, crowded) | select(0u, HOME, isHome);\n		let leader = addHost(body);\n		for (var trojan = 0; trojan < l.trojans; trojan++) {\n			let rolled = rockyKind(&r, zoneOf(g.lum, axis));\n			let shrunk = grow(rolled, rollSize(&r, rolled));\n			if (shrunk.kind == 0) { continue; }\n			var other = bodyAt(region, shrunk.kind, shrunk.size, rollPlanet(&r, shrunk.kind, shrunk.size, NONE, false, axis), axis);\n			other.leader = leader; other.sharedWith = leader;\n			other.world.incl = body.world.incl;\n			other.trojan = select(60, -60, d6(&r) <= 3);\n			_ = addBody(other);\n		}\n		if (!isYoung()) { continue; }\n		var y = slotStream(H(\"youth:\"), slot);\n		if (sun.protostar) {\n			var dust = bodyAt(region, 0, NONE, Planet(0, 0.0, 0.0, 2), axis);\n			dust.belt = addBelt(&y, g, slot, axis);\n			dust.leader = leader;\n			_ = addBody(dust);\n		}\n		for (var chunk = 0; chunk <= grown.chunks; chunk++) {\n			var chunkSize = largestYet();\n			let extra = chunk == grown.chunks;\n			if (!extra) { chunkSize -= d6(&y) - select(0, 1, sun.protostar); }\n			else if (!sun.primordial) { break; }\n			else if (d6(&y) != 6) { break; }\n			else { chunkSize = min(chunkSize, d6(&y)); }\n			if (chunkSize < 0) { continue; }\n			let number = n + f32(two(&y) - 7) / 10.0 * l.spread;\n			let near = max(g.inner, min(g.outer, axisOf(number)));\n			let chunkKind = kindOf(chunkSize);\n			var piece = bodyAt(region, chunkKind, chunkSize, rollPlanet(&y, chunkKind, chunkSize, NONE, false, near), near);\n			piece.leader = leader; piece.sharedWith = leader;\n			if (!paired) { steer(&y, &piece, host, 0, stretch() + select(2, 3, extra)); }\n			_ = addBody(piece);\n		}\n	}\n}\nfn spreadOver(total: i32, region: i32, left: ptr<function, i32>, part: f32) -> i32 {\n	let amount = select(f32(total) * part, f32(*left), region == regionCount - 1);\n	let given = i32(select(floor(amount), ceil(amount), region == 0));\n	*left -= given;\n	return given;\n}\n\nfn rollRogue() {\n	var r = systemStream(H(\"rogue-planet:\"));\n	var at = 3;\n	var roll = rnd(&r) * 10.0;\n	roll -= 3.0; if (roll <= 0.0) { at = 0; } else { roll -= 2.0; if (roll <= 0.0) { at = 1; } else { roll -= 1.0; if (roll <= 0.0) { at = 2; } } }\n	var k = 4; var size = 16 + at; var t = NONE;\n	if (at == 3) { k = 2; size = 9 + d6(&r); t = rollType(&r, 2, k, false); }\n	sun = adriftSun(uni(&r, 1.0, 13.0));\n	G[0].mass = 1.0; G[0].incl = 0.0;\n	var body = bodyAt(0, k, size, rollPlanet(&r, k, size, t, false, BIG), BIG);\n	body.world.period = BIG;\n	body.moonRng = systemStream(H(\"rogue-moons:\"));\n	body.climateRng = systemStream(H(\"rogue-climate:\"));\n	body.flags = CROWDED | ROGUE;\n	var skies = systemStream(H(\"rogue-envelope:\"));\n	if (k != 4) { if (rnd(&skies) < 0.5) { body.envelope = exp(uni(&skies, log(10.0), log(3000.0))); } }\n	_ = addHost(body);\n}\n\n@compute @workgroup_size(64)\nfn placeBodies(@builtin(global_invocation_id) id: vec3u) {\n	if (id.x >= job.count) { return; }\n	me = i32(id.x);\n	last = NONE;\n	searching = job.searching == 1u;\n	starCount = systems[me].starCount;\n	regionCount = systems[me].regionCount;\n	paired = systems[me].paired == 1u;\n	let capital = systems[me].capital == 1u;\n	S = systems[me].stars;\n	G = systems[me].regions;\n	useSeed(systems[me].seed, systems[me].attempt);\n	if (starCount == 0) { rollRogue(); return; }\n	if (regionCount == 0) { return; }\n	var all = 0.0;\n	for (var i = 0; i < regionCount; i++) { all += numberOf(G[i].outer) - numberOf(G[i].inner); }\n	let counts = rollCounts();\n	var left = counts;\n	var strange: array<vec2i, 3>;\n	var a = systemStream(H(\"anomalous-orbits:\"));\n	let odd = two(&a) - 9;\n	for (var i = 0; i < odd; i++) {\n		let roll = two(&a);\n		let what = select(select(select(select(5, 4, roll <= 11), 3, roll == 9), 2, roll == 8), 1, roll <= 7);\n		if (paired && what != 1 && what != 5) { continue; }\n		strange[i] = vec2i(what, ri(&a, 0, regionCount - 1));\n	}\n	for (var i = 0; i < regionCount; i++) {\n		around = G[i].center;\n		let part = (numberOf(G[i].outer) - numberOf(G[i].inner)) / all;\n		var x = left.x; var y = left.y; var z = left.z;\n		let giants = spreadOver(counts.x, i, &x, part);\n		let belts = spreadOver(counts.y, i, &y, part);\n		let rocky = spreadOver(counts.z, i, &z, part);\n		left = vec3i(x, y, z);\n		let mine = vec3i(select(0, strange[0].x, strange[0].y == i), select(0, strange[1].x, strange[1].y == i), select(0, strange[2].x, strange[2].y == i));\n		rollSlots(i, giants, belts, rocky, mine, capital);\n		fill(i);\n	}\n}\n", planets_default = "struct Sun { lum: f32, mass: f32, age: f32, sp: i32, irradiated: bool, protostar: bool, primordial: bool }\nvar<private> sun: Sun;\nfn isYoung() -> bool { return sun.protostar || sun.primordial; }\nfn isForming() -> bool { return sun.protostar && sun.age < 0.00199; }\nfn stretch() -> i32 { return select(select(0, 1, sun.primordial), 2, sun.protostar); }\nfn largestYet() -> i32 { return select(99, i32(floor(sun.age * 1000.0 + 0.001)), isYoung()); }\nfn shineOf(star: Star, lum: f32, mass: f32) -> Sun {\n	let protostar = star.age < 0.01 && star.mass < 8.0;\n	return Sun(lum, mass, star.age, star.sp, star.lc == 8 || star.lc == 9, protostar, star.age < 0.1 && !protostar);\n}\nfn adriftSun(age: f32) -> Sun { return Sun(0.0, 0.0, age, 9, false, false, false); }\nconst MIX_TYPES = array<i32, 110>(\n	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,\n	1, 4, 5, 0, 0, 1, 0, 0, 0, 0, 2, 1, 0, 0, 0,\n	7, 10, 0, 0, 0, 10, 7, 8, 9, 0, 7, 9, 0, 0, 0,\n	12, 14, 0, 0, 0, 12, 13, 0, 0, 0, 12, 0, 0, 0, 0,\n	15, 16, 0, 0, 0, 15, 0, 0, 0, 0, 15, 0, 0, 0, 0,\n	1, 4, 5, 0, 0, 1, 18, 0, 0, 0, 2, 1, 0, 0, 0,\n	1, 4, 5, 0, 0, 1, 18, 4, 5, 0, 2, 1, 4, 18, 5,\n	7, 8, 9, 0, 0);\nconst MIX_ODDS = array<i32, 110>(\n	1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0,\n	15, 2, 1, 0, 0, 1, 0, 0, 0, 0, 5, 1, 0, 0, 0,\n	5, 1, 0, 0, 0, 9, 9, 11, 7, 0, 2, 1, 0, 0, 0,\n	5, 1, 0, 0, 0, 2, 1, 0, 0, 0, 1, 0, 0, 0, 0,\n	5, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0,\n	15, 2, 1, 0, 0, 5, 1, 0, 0, 0, 2, 1, 0, 0, 0,\n	15, 2, 1, 0, 0, 12, 3, 2, 1, 0, 18, 12, 3, 2, 1,\n	1, 1, 1, 0, 0);\nfn pick(r: ptr<function, u32>, mix: i32) -> i32 {\n	var total = 0;\n	for (var i = 0; i < 5; i++) { total += MIX_ODDS[mix * 5 + i]; }\n	var roll = rnd(r) * f32(total);\n	var at = 0;\n	for (var i = 0; i < 5; i++) {\n		let odds = MIX_ODDS[mix * 5 + i];\n		if (odds == 0) { break; }\n		at = i;\n		roll -= f32(odds);\n		if (roll <= 0.0) { break; }\n	}\n	return MIX_TYPES[mix * 5 + at];\n}\nfn rollType(r: ptr<function, u32>, zone: i32, k: i32, scorched: bool) -> i32 {\n	if (!scorched) { return pick(r, k * 3 + zone); }\n	return select(select(select(select(16, 14, k == 3), 11, k == 2), 6, k == 1), 0, k == 0);\n}\nfn minKm(size: i32) -> f32 {\n	if (size == 0) { return 400.0; }\n	if (size == 1) { return 1000.0; }\n	if (size == 2) { return 2800.0; }\n	if (size < 16) { return f32(4000 + (size - 3) * 1600); }\n	return 12742.0 * select(select(8.0, 6.0, size == 17), 2.0, size == 16);\n}\nfn maxKm(size: i32) -> f32 {\n	if (size == 0) { return 800.0; }\n	if (size == 1) { return 2000.0; }\n	if (size == 2) { return 3600.0; }\n	if (size < 16) { return f32(5600 + (size - 3) * 1600); }\n	return 12742.0 * select(select(18.0, 12.0, size == 17), 6.0, size == 16);\n}\nfn volume(diameter: f32) -> f32 { let e = diameter / 12742.0; return e * e * e; }\nfn density(mass: f32, diameter: f32) -> f32 { return mass / volume(diameter); }\nfn gravityOf(mass: f32, diameter: f32) -> f32 { let e = diameter / 12742.0; return mass / (e * e); }\nfn kindOf(size: i32) -> i32 { return select(select(select(select(4, 3, size <= 15), 2, size <= 10), 1, size <= 4), 0, size < 0); }\nfn seedOf(mass: f32, diameter: f32) -> u32 { return bitcast<u32>(diameter) ^ reverseBits(bitcast<u32>(mass)); }\nconst DENSE_BASE = array<f32, 6>(0.03, 0.18, 0.5, 0.82, 1.15, 1.5);\nconst DENSE_STEP = array<f32, 6>(0.03, 0.029, 0.03, 0.03, 0.03, 0.05);\nstruct Ground { material: i32, density: f32 }\nfn rollGround(r: ptr<function, u32>, size: i32, axis: f32) -> Ground {\n	if (size >= 16) { return Ground(6, uni(r, 0.08, 0.35)); }\n	var beyond: f32;\n	if (sun.lum == 0.0) { beyond = f32(d6(r) - 2); } else { beyond = numberOf(axis) - numberOf(sqrt(sun.lum)); }\n	var roll = two(r) + select(-1 - i32(floor(beyond + 0.00002)), 1, beyond <= 0.00002);\n	if (size <= 4) { roll -= 1; } else if (size >= 10) { roll += 3; } else if (size >= 6) { roll += 1; }\n	if (sun.age > 10.0) { roll -= 1; }\n	let m = select(select(select(select(select(5, 4, roll <= 14), 3, roll <= 11), 2, roll <= 6), 1, roll <= 2), 0, roll <= -4);\n	return Ground(m, DENSE_BASE[m] + DENSE_STEP[m] * f32(two(r) - 2));\n}\nstruct Planet { typ: i32, diameter: f32, mass: f32, material: i32 }\nfn rollPlanet(r: ptr<function, u32>, k: i32, size: i32, fixedType: i32, scorched: bool, axis: f32) -> Planet {\n	if (k == 0) { return Planet(0, 0.0, 0.0, 2); }\n	var t = fixedType;\n	if (t < 0) { t = rollType(r, zoneOf(sun.lum, axis), k, scorched); }\n	var part = rnd(r);\n	if (size == 16) { part = pow(part, 2.4); }\n	let diameter = minKm(size) + (maxKm(size) - minKm(size)) * part;\n	let ground = rollGround(r, size, axis);\n	return Planet(t, diameter, ground.density * volume(diameter), ground.material);\n}\nfn rollSize(r: ptr<function, u32>, k: i32) -> i32 {\n	if (k == 4) { return 16 + wpick3(r, vec3f(3.0, 2.0, 1.0)); }\n	return ri(r, select(select(select(-1, 11, k == 3), 5, k == 2), 0, k == 1), select(select(select(-1, 15, k == 3), 10, k == 2), 4, k == 1));\n}\nfn rockyKind(r: ptr<function, u32>, zone: i32) -> i32 { return 1 + wpick3(r, vec3f(2.0, select(2.0, 3.0, zone == 1), 1.0)); }\n", random_default = "var<private> digits: array<u32, 24>;\nvar<private> digitCount: u32;\n\nfn mul64(a: u32, b: u32) -> vec2u {\n	let al = a & 0xffffu; let ah = a >> 16u; let bl = b & 0xffffu; let bh = b >> 16u;\n	let p0 = al * bl; let p1 = al * bh; let p2 = ah * bl; let p3 = ah * bh;\n	let mid = (p0 >> 16u) + (p1 & 0xffffu) + (p2 & 0xffffu);\n	return vec2u((p0 & 0xffffu) | (mid << 16u), p3 + (p1 >> 16u) + (p2 >> 16u) + (mid >> 16u));\n}\nfn ch(h: u32, c: u32) -> u32 { return (h ^ c) * 16777619u; }\nfn dig(h0: u32, n: u32) -> u32 {\n	var h = h0; var p = 1u;\n	while (n / p >= 10u) { p *= 10u; }\n	while (p > 0u) { h = ch(h, 48u + (n / p) % 10u); p /= 10u; }\n	return h;\n}\nfn write(n: u32) {\n	var p = 1u;\n	while (n / p >= 10u) { p *= 10u; }\n	while (p > 0u) { digits[digitCount] = 48u + (n / p) % 10u; digitCount++; p /= 10u; }\n}\nfn useSeed(seed: u32, attempt: u32) {\n	digitCount = 0u;\n	write(seed);\n	if (attempt == 0u) { return; }\n	let home = array<u32, 6>(58u, 104u, 111u, 109u, 101u, 58u);\n	for (var i = 0u; i < 6u; i++) { digits[digitCount] = home[i]; digitCount++; }\n	write(attempt);\n}\nfn sd(h0: u32) -> u32 {\n	var h = h0;\n	for (var i = 0u; i < digitCount; i++) { h = ch(h, digits[i]); }\n	return h;\n}\nfn done(h: u32) -> u32 {\n	let a = select(h, ~h + 1u, h >= 0x80000000u);\n	return select(a, 1u, a == 0u);\n}\nfn create(seed: u32) -> u32 {\n	let m = mul64(seed, 9301u);\n	let lo = m.x + 49297u;\n	let hi = m.y + select(0u, 1u, lo < m.x);\n	return ((lo % HALF_SEED) + hi * 4u) % HALF_SEED + 1u;\n}\nfn next(r: ptr<function, u32>) -> u32 {\n	let m = mul64(*r, 16807u);\n	var s = (m.x & PRIME) + ((m.y << 1u) | (m.x >> 31u));\n	if (s >= PRIME) { s -= PRIME; }\n	*r = s;\n	return s - 1u;\n}\nfn rnd(r: ptr<function, u32>) -> f32 { return f32(next(r)) / 2147483646.0; }\nfn uni(r: ptr<function, u32>, lo: f32, hi: f32) -> f32 { return rnd(r) * (hi - lo) + lo; }\nfn below(r: ptr<function, u32>, n: u32) -> u32 {\n	let m = mul64(next(r), n);\n	let q = (m.y << 1u) | (m.x >> 31u);\n	return q + select(0u, 1u, 2u * q + (m.x & PRIME) >= HALF_SEED);\n}\nfn ri(r: ptr<function, u32>, lo: i32, hi: i32) -> i32 { return lo + i32(below(r, u32(hi - lo + 1))); }\nfn d6(r: ptr<function, u32>) -> i32 { return 1 + i32(below(r, 6u)); }\nfn d3(r: ptr<function, u32>) -> i32 { return 1 + i32(below(r, 3u)); }\nfn two(r: ptr<function, u32>) -> i32 { let a = d6(r); return a + d6(r); }\nfn share(r: ptr<function, u32>) -> f32 { return uni(r, 0.1, 0.9); }\nfn cbrt(x: f32) -> f32 { return select(pow(x, 1.0 / 3.0), 0.0, x <= 0.0); }\nfn wpick3(r: ptr<function, u32>, w: vec3f) -> i32 {\n	var roll = rnd(r) * (w.x + w.y + w.z);\n	roll -= w.x; if (roll <= 0.0) { return 0; }\n	roll -= w.y; if (roll <= 0.0) { return 1; }\n	return 2;\n}\n\nconst AXIS = array<f32, 21>(0.0, 0.4, 0.7, 1.0, 1.6, 2.8, 5.2, 10.0, 20.0, 40.0, 77.0, 154.0, 308.0, 615.0, 1230.0, 2500.0, 4900.0, 9800.0, 19500.0, 39500.0, 78700.0);\nfn axisOf(n: f32) -> f32 {\n	if (n <= 0.0) { return 0.0; }\n	if (n >= 20.0) { return 78700.0; }\n	let w = i32(floor(n));\n	let a = AXIS[w];\n	return a + (AXIS[w + 1] - a) * (n - f32(w));\n}\nfn numberOf(x: f32) -> f32 {\n	if (x <= 0.0) { return 0.0; }\n	if (x >= 78700.0) { return 20.0; }\n	var w = 0;\n	while (x > AXIS[w + 1]) { w++; }\n	let a = AXIS[w];\n	return f32(w) + (x - a) / (AXIS[w + 1] - a);\n}\nfn kelvinAt(lum: f32, axis: f32) -> f32 { return select(279.0 * sqrt(sqrt(lum) / axis), 2.7, lum == 0.0); }\nfn zoneOf(lum: f32, axis: f32) -> i32 {\n	let k = kelvinAt(lum, axis);\n	if (k > 344.15) { return 0; }\n	return select(2, 1, k > 232.15);\n}\nfn eccentric(r: ptr<function, u32>, modifier: i32) -> f32 {\n	let roll = two(r) + modifier;\n	if (roll <= 5) { return 0.0; }\n	var lo = 0.4; var hi = 0.9;\n	if (roll <= 7) { lo = 0.01; hi = 0.03; }\n	else if (roll <= 9) { lo = 0.04; hi = 0.09; }\n	else if (roll == 10) { lo = 0.1; hi = 0.35; }\n	else if (roll == 11) { lo = 0.15; hi = 0.65; }\n	return uni(r, lo, hi);\n}\nfn inclination(r: ptr<function, u32>) -> f32 {\n	var flips = 0;\n	var roll = two(r);\n	while (roll == 12) { flips++; roll = two(r); }\n	var angle = f32(d6(r));\n	if (roll <= 6) { angle /= 2.0; }\n	else if (roll == 8) { angle += f32(d6(r)); }\n	else if (roll == 9) { angle = (angle + f32(d6(r))) * 3.0; angle += f32(d6(r)); }\n	else if (roll == 10) { angle = (angle + 1.0) * 5.0; angle += f32(d6(r)); }\n	else if (roll == 11) { angle = (angle + f32(two(r))) * 5.0; angle -= f32(d6(r)); }\n	return select(angle, 180.0 - angle, (flips & 1) == 1);\n}\nfn systemStream(h: u32) -> u32 { return create(done(sd(h))); }\n", spin_default = "fn rollTilt(r: ptr<function, u32>) -> f32 {\n	let roll = two(r);\n	var lo = 144.0; var hi = 180.0;\n	if (roll <= 4) { lo = 0.01; hi = 0.1; }\n	else if (roll <= 5) { lo = 0.2; hi = 1.2; }\n	else if (roll <= 6) { lo = 1.0; hi = 6.0; }\n	else if (roll <= 7) { lo = 7.0; hi = 12.0; }\n	else if (roll <= 9) { lo = 10.0; hi = 35.0; }\n	else {\n		let extreme = d6(r);\n		if (extreme <= 2) { lo = 20.0; hi = 70.0; } else if (extreme <= 4) { lo = 40.0; hi = 90.0; } else if (extreme <= 5) { lo = 91.0; hi = 126.0; }\n	}\n	return uni(r, lo, hi);\n}\nfn rollDay(r: ptr<function, u32>, step: i32, extra: i32) -> f32 {\n	var turn = (two(r) - 2) * step + 2 + d6(r) + extra;\n	var day = turn;\n	while (turn > 40) {\n		if (d6(r) < 5) { break; }\n		turn = (two(r) - 2) * step + d6(r);\n		day += turn;\n	}\n	return f32(day) * uni(r, 0.95, 1.05);\n}\nfn gripOf(size: i32, ecc: f32, tilt: f32, pressure: f32) -> i32 {\n	var m = (size + 2) / 3;\n	if (ecc > 0.1) { m -= i32(floor(ecc * 10.0)); }\n	if (tilt > 30.0) { m -= 2; }\n	if (tilt >= 60.0 && tilt <= 120.0) { m -= 4; }\n	if (tilt >= 80.0 && tilt <= 100.0) { m -= 4; }\n	if (pressure > 2.5) { m -= 2; }\n	return m + select(select(4, 2, sun.age < 10.0), -2, sun.age < 1.0);\n}\nstruct Spin { day: f32, tilt: f32, lock: i32, pull: i32 }\nfn settleSpin(r: ptr<function, u32>, modifier: i32, period: f32, lock: i32, day: f32, tilt: f32, mutual: bool) -> Spin {\n	var roll = two(r) + modifier;\n	if (!mutual && roll >= 12) { if (two(r) == 12) { roll = two(r); } }\n	var upright = tilt;\n	if (tilt > 3.0) { upright = f32(two(r)) / 10.0; }\n	if (mutual) { return Spin(period, upright, lock, 12); }\n	if (roll >= 12) { return Spin(period, upright, lock, modifier); }\n	if (roll == 11) { return Spin(period * 2.0 / 3.0, upright, 1, modifier); }\n	if (roll == 10) { return Spin(f32(d6(r)) * 240.0, select(tilt, 180.0 - tilt, tilt < 90.0), 0, modifier); }\n	if (roll == 9) { return Spin(f32(d6(r)) * 120.0, tilt, 0, modifier); }\n	return Spin(day * select(select(select(select(1.0, 1.5, roll == 5), 2.0, roll == 6), 3.0, roll == 7), 5.0, roll == 8), tilt, 0, modifier);\n}\nfn coreHeat(size: i32, dense: f32, moonSizes: i32, isMoon: bool) -> f32 {\n	let stress = f32(size) - sun.age + select(0.0, 1.0, isMoon) + select(select(0.0, -1.0, dense < 0.5), 2.0, dense > 1.0) + f32(moonSizes);\n	let f = floor(stress);\n	return select(f * f, 0.0, stress < 1.0);\n}\nfn settledType(r: ptr<function, u32>, t: i32, k: i32, zone: i32, tidal: f32, heat: f32) -> i32 {\n	let total = heat + tidal;\n	if (k == 1 && total > 1000.0) { return 3; }\n	let restless = t == 4 || t == 5;\n	if ((t == 1 || t == 18) && tidal > 5.0) { return select(4, 5, rnd(r) < 1.0 / 3.0); }\n	if (t == 1 && total > 20.0) { return 18; }\n	if ((restless || t == 18) && total < 1.0) {\n		if (zone == 2) { if (rnd(r) >= 0.5) { return 2; } }\n		return 1;\n	}\n	return select(t, 18, restless && tidal < 1.0);\n}\nfn mature(r: ptr<function, u32>, t0: i32, k: i32, zone: i32, tidal: f32, heat: f32, size: i32) -> i32 {\n	let t = settledType(r, t0, k, zone, tidal, heat);\n	if (!isYoung() || t == 3 || k == 4 || size < 2) { return t; }\n	let grown = f32(size - 2);\n	return select(20 + k, t, sun.age * 1000.0 / (grown * grown + 2.0) >= 1.0);\n}\nfn settleMaterial(material: i32, mass: f32, diameter: f32) -> i32 {\n	if ((material != 2 && material != 3) || sun.sp < 3) { return material; }\n	var r = create(done(dig(H(\"carbon:\"), seedOf(mass, diameter))));\n	return select(material, 7, rnd(&r) < 0.01);\n}\nfn surgeOf(mass: f32, diameter: f32, raiser: f32, distance: f32) -> f32 {\n	let radius = diameter / 2.0;\n	let x = radius / distance;\n	return (raiser / mass) * radius * x * x * x * 1000.0;\n}\n\nvar<private> B: World;\nvar<private> M: array<World, 18>;\nvar<private> moonCount: i32;\n\nfn useBody(b: Body) {\n	B = b.world;\n	if ((b.flags & ROGUE) != 0u) { sun = adriftSun(b.age); return; }\n	let region = systems[b.system].regions[b.region];\n	sun = shineOf(systems[b.system].stars[region.host], region.lum, region.mass);\n}\n", stars_default = "const MASSES = array<f32, 110>(\n	200, 80, 60, 30, 20, 15, 13, 12, 12, 13, 14, 18, 20, 25, 30,\n	150, 60, 40, 25, 15, 13, 12, 10, 10, 11, 12, 13, 15, 20, 25,\n	130, 40, 30, 20, 14, 11, 10, 8, 8, 10, 10, 12, 14, 16, 18,\n	110, 30, 20, 10, 8, 6, 4, 3, 2.5, 2.4, 1.1, 1.5, 1.8, 2.4, 8,\n	20, 20, 20, 10, 4, 2.3, 2, 1.5, 1.7, 1.2, 1.5, 1.5, 1.5, 1.5, 1.5,\n	90, 60, 18, 5, 2.2, 1.8, 1.5, 1.3, 1.08, 0.9, 0.8, 0.7, 0.5, 0.16, 0.08, 0.06, 0.05, 0.04, 0.025, 0.013,\n	2, 1.5, 0.5, 0.4, 0.4, 0.5, 0.6, 0.7, 0.8, 0.7, 0.6, 0.5, 0.4, 0.12, 0.075);\nconst DIAMETERS = array<f32, 110>(\n	25, 22, 20, 60, 120, 180, 210, 280, 330, 360, 420, 600, 900, 1200, 1800,\n	24, 20, 14, 25, 50, 75, 85, 115, 135, 150, 180, 260, 380, 600, 800,\n	22, 18, 12, 14, 30, 45, 50, 66, 77, 90, 110, 160, 230, 350, 500,\n	21, 15, 10, 6, 5, 5, 5, 5, 10, 15, 20, 40, 60, 100, 200,\n	8, 8, 8, 5, 4, 3, 3, 2, 3, 4, 6, 6, 6, 6, 6,\n	20, 12, 7, 3.5, 2.2, 2, 1.7, 1.5, 1.04, 0.95, 0.9, 0.8, 0.7, 0.2, 0.1, 0.08, 0.09, 0.11, 0.1, 0.1,\n	0.18, 0.18, 0.2, 0.5, 0.5, 0.6, 0.6, 0.8, 0.8, 0.7, 0.6, 0.5, 0.4, 0.1, 0.08);\nconst CLEARS = array<f32, 105>(\n	0.63, 0.55, 0.5, 1.67, 3.34, 4.17, 4.42, 5, 5.21, 5.34, 5.59, 6.17, 6.8, 7.2, 7.8,\n	0.6, 0.5, 0.35, 0.63, 1.4, 2.17, 2.5, 3.25, 3.59, 3.84, 4.17, 4.84, 5.42, 6.17, 6.59,\n	0.55, 0.45, 0.3, 0.35, 0.75, 1.17, 1.33, 1.87, 2.24, 2.67, 3.17, 4, 4.59, 5.3, 5.92,\n	0.53, 0.38, 0.25, 0.15, 0.13, 0.13, 0.13, 0.13, 0.25, 0.38, 0.5, 1, 1.68, 3, 4.34,\n	0.2, 0.2, 0.2, 0.13, 0.1, 0.07, 0.07, 0.06, 0.07, 0.1, 0.15, 0.15, 0.15, 0.15, 0.15,\n	0.5, 0.3, 0.18, 0.09, 0.06, 0.05, 0.04, 0.03, 0.03, 0.02, 0.02, 0.02, 0.02, 0.01, 0.01,\n	0.01, 0.01, 0.01, 0.01, 0.015, 0.015, 0.015, 0.015, 0.02, 0.02, 0.02, 0.01, 0.01, 0.01, 0.01);\nconst HEATS = array<f32, 20>(50000, 40000, 30000, 15000, 10000, 8000, 7500, 6500, 5920, 5600, 5200, 4400, 3700, 3000, 2400, 1850, 1300, 900, 550, 300);\n\nstruct Kind { sp: i32, lc: i32, sub: i32, fixed: f32, part: f32 }\n\nfn placeIn(sp: i32, sub: i32, length: i32) -> vec2f {\n	let p = f32(2 * sp) + f32(2 * sub) / 9.0;\n	let low = clamp(i32(floor(p)), 0, length - 2);\n	return vec2f(f32(low), p - f32(low));\n}\nfn massOfKind(k: Kind, lc: i32) -> f32 {\n	let p = placeIn(k.sp, k.sub, select(15, 20, lc == 5));\n	let at = i32(p.x) + lc * 15 + select(0, 5, lc == 6);\n	return MASSES[at] + (MASSES[at + 1] - MASSES[at]) * p.y;\n}\nfn diameterOfKind(k: Kind) -> f32 {\n	let p = placeIn(k.sp, k.sub, select(15, 20, k.lc == 5));\n	let at = i32(p.x) + k.lc * 15 + select(0, 5, k.lc == 6);\n	return DIAMETERS[at] + (DIAMETERS[at + 1] - DIAMETERS[at]) * p.y;\n}\nfn clearedOfKind(k: Kind) -> f32 {\n	if (k.sp >= 10) { return 0.001; }\n	if (k.sp >= 7) { return 0.005; }\n	let p = placeIn(k.sp, k.sub, 15);\n	let at = i32(p.x) + k.lc * 15;\n	return CLEARS[at] + (CLEARS[at + 1] - CLEARS[at]) * p.y;\n}\nfn heatOfKind(k: Kind) -> f32 {\n	let p = placeIn(k.sp, k.sub, 20);\n	let at = i32(p.x);\n	return HEATS[at] + (HEATS[at + 1] - HEATS[at]) * p.y;\n}\nfn kind(sp: i32, lc: i32, sub: i32) -> Kind { return Kind(sp, lc, sub, 0.0, 1.0); }\nfn brownDwarf(r: ptr<function, u32>) -> Kind { let sp = ri(r, 7, 9); return kind(sp, 5, ri(r, 0, 9)); }\nfn remnantKind(r: ptr<function, u32>, sp: i32) -> Kind {\n	var lc = 5;\n	if (sp == 11) { lc = 7 + wpick3(r, vec3f(75.0, 20.0, 5.0)); }\n	return kind(sp, lc, ri(r, 0, 9));\n}\nfn spectrum(r: ptr<function, u32>) -> Kind {\n	var result = two(r);\n	var lc = 5;\n	if (result <= 3) {\n		result = two(r) + 2;\n		let roll = two(r);\n		if (roll <= 5) { lc = 6; }\n		else if (roll <= 8) { lc = 4; }\n		else if (roll <= 10) { lc = 3; }\n		else {\n			let giant = two(r);\n			lc = select(select(select(0, 1, giant == 11), 2, giant <= 10), 3, giant <= 8);\n		}\n	}\n	if (result <= 6 && (lc == 4 || lc == 3)) { result += 5; }\n	var sp = 4;\n	if (result <= 6) { sp = 6; }\n	else if (result <= 8) { sp = 5; }\n	else if (result == 11) { sp = select(3, 4, lc == 6); }\n	else if (result == 12) {\n		let roll = two(r);\n		if (roll <= 9 && lc != 6) { sp = 2; }\n		else { sp = select(0, 1, roll <= 11 || lc == 4); }\n	}\n	var sub = ri(r, 0, 9);\n	if (sp == 5 && sub > 4) { sub -= 5; }\n	return kind(sp, lc, sub);\n}\nconst WIDE = array<i32, 11>(0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4);\nconst CLOSE = array<i32, 11>(0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4);\nconst DEAD_WAYS = array<i32, 11>(0, 0, 1, 1, 1, 1, 1, 2, 2, 4, 4);\n\nfn lesser(r: ptr<function, u32>, p: Star) -> Kind {\n	if (p.sp == 10) { return brownDwarf(r); }\n	if (p.sp > 10) { return remnantKind(r, p.sp - 1); }\n	let sub = ri(r, 0, 9);\n	if (p.sp == 6 && sub > p.sub) { return brownDwarf(r); }\n	return kind(min(p.sp + 1, 6), select(p.lc, 5, p.lc == 4), sub);\n}\nfn companion(r: ptr<function, u32>, p: Star, close: bool) -> Kind {\n	var k = kind(p.sp, p.lc, p.sub);\n	var wantLesser = false;\n	var way = 3;\n	let dead = p.sp >= 10;\n	if (p.sp < 7 || dead) {\n		let modifier = select(0, -1, p.lc == 3 || p.lc == 4);\n		let at = clamp(two(r) + modifier - 2, 0, 10);\n		way = WIDE[at];\n		if (dead) { way = DEAD_WAYS[at]; } else if (close) { way = CLOSE[at]; }\n		if (way == 0) {\n			let other = clamp(two(r) + modifier - 2, 0, 10);\n			if (other >= 6) { k = brownDwarf(r); } else { k = remnantKind(r, select(10, 11, other == 0)); }\n		}\n	}\n	if (way == 1) {\n		k = spectrum(r);\n		wantLesser = !dead && (k.sp < p.sp || (k.sp == p.sp && k.sub < p.sub) || massOfKind(k, k.lc) > p.mass);\n	} else if (way == 2) { wantLesser = true; }\n	else if (way == 3) {\n		let step = d6(r);\n		if (dead) { k.fixed = max(p.mass * (1.0 - f32(step) / 10.0), select(select(2.2, 1.1, p.sp == 11), 0.11, p.sp == 10)); }\n		else {\n			k.sub = p.sub + step;\n			if (k.sub > 9) { k.sub -= 10; k.sp = min(k.sp + 1, select(6, 9, p.sp >= 7)); }\n		}\n	} else if (way == 4) {\n		let part = 1.0 - f32(d6(r) - 1) / 100.0;\n		if (dead) { k.fixed = p.mass * part; } else { k.part = part; }\n	}\n	var tries = select(0, -1, wantLesser);\n	loop {\n		if (tries >= 0) {\n			if (dead) { return k; }\n			if (tries == 4) { break; }\n			if (k.sp > 6 || massOfKind(k, k.lc) * k.part <= p.mass) { return k; }\n		}\n		k = lesser(r, p);\n		tries++;\n	}\n	return brownDwarf(r);\n}\nfn capAge(r: ptr<function, u32>, age: f32) -> f32 { if (age > 14.0) { return uni(r, 13.0, 14.0); } return age; }\nfn sinceDeath(r: ptr<function, u32>, mass: f32) -> f32 {\n	let a = f32(d6(r)) * 2.0;\n	let b = d3(r); let c = d3(r);\n	return a + f32(b + c) * mass - 2.0 + share(r);\n}\nfn lifespanOf(mass: f32) -> f32 { return 10.0 / pow(max(mass, 1e-6), 2.5); }\n\nfn rollStar(r: ptr<function, u32>, star: i32, sunlike: bool) {\n	var s = S[star];\n	let alone = s.parent < 0;\n	var p: Star;\n	if (!alone) { p = S[s.parent]; }\n	var k: Kind;\n	if (alone && sunlike) {\n		k = kind(3 + wpick3(r, vec3f(2.0, 4.0, 3.0)), 5, 0);\n		k.sub = ri(r, 0, 9);\n		if (k.sp == 5 && k.sub > 4) { k.sub -= 5; }\n	} else if (alone) {\n		k = spectrum(r);\n		if (rnd(r) > 0.95) {\n			var roll = rnd(r) * 0.8;\n			var odds = array<f32, 6>(0.1 / 3.0, 0.1 / 3.0, 0.1 / 3.0, 0.5, 0.1, 0.1);\n			var at = 0;\n			for (; at < 5; at++) { roll -= odds[at]; if (roll <= 0.0) { break; } }\n			k = remnantKind(r, 7 + at);\n		}\n	} else { k = companion(r, p, s.role == 1); }\n	if (k.sp == 9 && k.sub > 5) { k.sub = ri(r, 0, 5); }\n	let dead = k.sp >= 10;\n	var mass = k.fixed;\n	if (mass == 0.0) {\n		if (!dead) { mass = massOfKind(k, k.lc) * k.part; }\n		else if (k.sp == 12) {\n			mass = 1.1;\n			var rolls = 0;\n			loop { let roll = d6(r); mass += f32(roll); rolls++; if (roll != 6) { break; } }\n			for (var i = 0; i < rolls; i++) { mass += f32(ri(r, 1, 10)) / 10.0 + select(0.0, 1.1, i > 0); }\n		} else if (k.sp == 10) {\n			let a = f32(two(r) - 1) / 10.0;\n			mass = min(a + f32(ri(r, 1, 10)) / 100.0, select(p.mass * 0.9, BIG, alone));\n		} else {\n			let roll = d6(r);\n			mass = 1.0 + f32(roll) / 10.0;\n			if (roll == 6) { mass += f32(d6(r) - 1) / 10.0; }\n		}\n	}\n	var temperature = 0.0;\n	var diameter: f32;\n	if (!dead) { temperature = heatOfKind(k); diameter = diameterOfKind(k) * k.part; }\n	else {\n		if (k.sp != 12) { temperature = f32(ri(r, 1000, 40000)) * mass / 0.6; }\n		if (k.sp == 10) { diameter = 0.01 / mass; }\n		else if (k.sp == 11) { diameter = f32(19 + d6(r)) / 1.4e6; }\n		else { diameter = 4.2185714 * mass * uni(r, 0.75, 1.25); }\n	}\n	s.sp = k.sp; s.lc = k.lc; s.sub = k.sub; s.mass = mass; s.diameter = diameter; s.temperature = temperature;\n	if (k.sp == 12) { s.lum = uni(r, 0.01, 10.0); }\n	else { let t = temperature / 5772.0; s.lum = diameter * diameter * t * t * t * t; }\n	s.cleared = max(clearedOfKind(k), diameter * SUN_RADIUS_AU);\n	var age: f32;\n	if (alone) {\n		age = f32(d6(r)) * 2.0;\n		age += f32(d3(r)) - 2.0;\n		age += share(r);\n		if (sunlike) { age = uni(r, 3.0, min(8.0, lifespanOf(massOfKind(k, 5)))); }\n		else if (dead) { age += sinceDeath(r, mass); }\n		else {\n			let lifespan = lifespanOf(massOfKind(k, 5));\n			if (mass > 0.9) { age = lifespan * share(r); }\n			let subgiant = lifespan / (4.0 + massOfKind(k, 4));\n			if (k.lc == 4) { age = lifespan + subgiant * share(r); }\n			if (k.lc == 3) { age = lifespan + subgiant + (lifespan / (10.0 * mass * mass * mass)) * share(r); }\n			if (k.lc == 5 || k.lc == 6) {\n				if (rnd(r) < 0.01) {\n					if (rnd(r) < 0.25) { let a = ri(r, 1, 10); age = 0.01 / f32(a + ri(r, 1, 10)); }\n					else { age = uni(r, 0.01, 0.1); }\n				}\n			}\n		}\n		age = capAge(r, age);\n	} else if (!dead) { age = p.age; }\n	else {\n		age = lifespanOf(mass) * share(r);\n		age = capAge(r, age + sinceDeath(r, mass));\n	}\n	s.age = age;\n	S[star] = s;\n}\nfn lobe(a: i32, b: i32) -> f32 {\n	let c = cbrt(S[a].mass / S[b].mass);\n	return S[a].diameter * SUN_RADIUS_AU / ((0.49 * c * c) / (0.6 * c * c + log(1.0 + c)));\n}\nfn closestPass(a: i32, b: i32) -> f32 { return max(lobe(a, b), lobe(b, a)); }\n\nfn addStar(r: ptr<function, u32>, parent: i32, role: i32, sunlike: bool) -> i32 {\n	let star = starCount;\n	starCount++;\n	S[star] = Star();\n	S[star].parent = parent; S[star].role = role;\n	rollStar(r, star, sunlike);\n	if (parent < 0) { return star; }\n	var number: f32;\n	let die = f32(d6(r));\n	if (role == 2) { number = max(0.5, die - 1.0); }\n	else if (role == 3) { number = die + 5.0; }\n	else if (role == 4) { number = die + 11.0; }\n	else if (S[parent].lc <= 3) { number = die * numberOf(S[parent].cleared); }\n	else { number = die / 10.0 + f32(two(r) - 7) / 100.0; }\n	let nested = select(1, 0, S[parent].parent < 0);\n	let settled = select(0, 1, number < 1.0 && S[star].age > 1.0);\n	let ecc = eccentric(r, 2 + nested - settled);\n	S[star].incl = inclination(r);\n	S[star].ecc = ecc;\n	S[star].axis = max(axisOf(number), max(S[parent].cleared, closestPass(star, parent)) / (1.0 - ecc));\n	return star;\n}\nfn childless(star: i32) -> bool { let sp = S[star].sp; return sp == 9 || sp == 11 || sp == 12; }\nfn stablePass(axis: f32, ecc: f32, ratio: f32) -> f32 { return 2.8 * axis * pow(((1.0 + ratio) * (1.0 + ecc)) / sqrt(1.0 - ecc), 0.4); }\nfn rollStars(seed: u32, sunlike: bool) {\n	var rng = create(seed);\n	starCount = 0;\n	var target_ = 11;\n	var holder = 0;\n	for (var step = 0; step < 8; step++) {\n		if (step == 0) {\n			_ = addStar(&rng, -1, 0, sunlike);\n			if (sunlike) { break; }\n			let sp = S[0].sp; let lc = S[0].lc;\n			if (sp > 6) { target_ = 12; }\n			else if (lc < 5 || sp <= 3) { target_ = 10; }\n			else if (sp == 6) { target_ = 12; }\n			if (childless(0)) { break; }\n			continue;\n		}\n		let close = (step & 1) == 1;\n		if (!close) { holder = -1; }\n		else if (holder < 0 || childless(holder)) { continue; }\n		if (two(&rng) < target_) { continue; }\n		let added = addStar(&rng, select(0, holder, close), select(1 + step / 2, 1, close), false);\n		if (!close) { holder = added; }\n	}\n	if (starCount == 3 && isPaired()) {\n		let ecc = S[2].ecc;\n		let mass = S[0].mass + S[1].mass;\n		let reach = S[1].axis * (1.0 + S[1].ecc);\n		let gapAt = max(max(stablePass(S[1].axis, ecc, S[2].mass / mass), reach * S[1].mass / mass + closestPass(0, 2)), max(reach * S[0].mass / mass + closestPass(1, 2), S[0].cleared));\n		S[2].axis = max(S[2].axis, gapAt / (1.0 - ecc));\n	} else {\n		var order: array<i32, 8>; var n = 0;\n		for (var s = 1; s < starCount; s++) {\n			if (S[s].parent != 0) { continue; }\n			var at = n;\n			while (at > 0 && S[order[at - 1]].axis > S[s].axis) { order[at] = order[at - 1]; at--; }\n			order[at] = s; n++;\n		}\n		for (var i = 1; i < n; i++) {\n			let a = order[i - 1]; let b = order[i];\n			let ratio = pairMass(b) / (pairMass(0) + pairMass(a));\n			S[b].axis = max(S[b].axis, max(stablePass(S[a].axis, S[b].ecc, ratio), S[a].axis * (1.0 + S[a].ecc) / (1.0 - S[b].ecc)));\n		}\n	}\n	for (var s = 1; s < starCount; s++) {\n		let p = S[s].parent;\n		let mass = select(pairMass(p) + pairMass(s), S[p].mass + S[s].mass, S[s].role == 1);\n		let axis = S[s].axis;\n		S[s].years = sqrt(axis * axis * axis / mass);\n	}\n	if (S[0].sp < 10) {\n		var oldest = 0.0;\n		for (var s = 0; s < starCount; s++) { oldest = max(oldest, S[s].age); }\n		for (var s = 0; s < starCount; s++) { if (S[s].sp < 10) { S[s].age = oldest; } }\n	}\n}\n\nvar<private> G: array<Region, 4>;\nvar<private> regionCount: i32;\nvar<private> paired: bool;\nfn outermostAround(axis: f32, e: f32, part: f32) -> f32 {\n	if (part < 0.1 || part > 0.9 || e > 0.8) { return 0.0; }\n	return axis * (0.464 - 0.38 * part - 0.631 * e + 0.586 * part * e + 0.15 * e * e - 0.198 * part * e * e);\n}\nfn limitOf(star: i32, other: i32, gap: f32, ecc: f32) -> f32 {\n	let gapAt = gap * (1.0 - ecc);\n	return min(gapAt, gapAt * cbrt(pairMass(star) / (3.0 * pairMass(other))) / 3.0);\n}\nfn ceilingOf(star: i32) -> f32 {\n	let parent = S[star].parent;\n	let siblings = select(parent, star, parent < 0);\n	var top = BIG;\n	if (parent >= 0) { top = limitOf(star, parent, S[star].axis, S[star].ecc); }\n	for (var o = 1; o < starCount; o++) {\n		if (o == star || S[o].parent != siblings || S[o].role == 1) { continue; }\n		top = min(top, limitOf(star, o, abs(S[o].axis - S[star].axis), S[o].ecc));\n	}\n	return top;\n}\nfn addRegion(g: Region) {\n	let outer = min(g.outer, 78700.0);\n	if (g.inner < outer) { G[regionCount] = g; G[regionCount].outer = outer; regionCount++; }\n}\nfn rollRegions() {\n	regionCount = 0;\n	paired = isPaired();\n	if (paired) {\n		let mass = S[0].mass + S[1].mass;\n		let reach = S[1].axis * (1.0 + S[1].ecc);\n		var top = BIG;\n		if (starCount == 3) { top = outermostAround(S[2].axis, S[2].ecc, S[2].mass / (mass + S[2].mass)); }\n		for (var s = 0; s < starCount; s++) {\n			let wide = s == 2;\n			let other = select(mass - S[s].mass, mass, wide);\n			let orbit = select(1, 2, wide);\n			let limit = outermostAround(S[orbit].axis, S[orbit].ecc, other / (S[s].mass + other));\n			addRegion(Region(s, s, S[s].cleared, select(min(limit, top - reach * other / mass), limit, wide), S[s].mass, S[s].lum, S[orbit].incl, 0.0));\n		}\n		let part = min(S[0].mass, S[1].mass) / mass;\n		let e = S[1].ecc;\n		var inner = BIG;\n		if (part >= 0.1 && part <= 0.5 && e <= 0.7) {\n			inner = S[1].axis * (1.6 + 5.1 * e - 2.22 * e * e + 4.12 * part - 4.27 * e * part - 5.09 * part * part + 4.61 * e * e * part * part);\n		}\n		inner = max(inner, max(reach * S[1].mass / mass + S[0].cleared, reach * S[0].mass / mass + S[1].cleared));\n		addRegion(Region(-1, 0, inner, top, mass, S[0].lum + S[1].lum, S[1].incl, 0.0));\n		return;\n	}\n	var order: array<i32, 8>; var n = 0;\n	for (var s = 0; s < starCount; s++) {\n		if (S[s].role == 1) { continue; }\n		var at = n;\n		while (at > 0 && S[order[at - 1]].axis > S[s].axis) { order[at] = order[at - 1]; at--; }\n		order[at] = s; n++;\n	}\n	for (var i = 0; i < n; i++) {\n		let s = order[i];\n		addRegion(Region(s, s, S[s].cleared, ceilingOf(s), S[s].mass, pairLum(s), 0.0, 0.0));\n	}\n}\n\n@compute @workgroup_size(64)\nfn rollSystems(@builtin(global_invocation_id) id: vec3u) {\n	if (id.x >= job.count) { return; }\n	let ask = asked[id.x];\n	let capital = (ask.x >> 31u) == 1u;\n	let seed = done(dig(job.galaxy, ask.x & PRIME));\n	useSeed(seed, 0u);\n	starCount = 0;\n	regionCount = 0;\n	paired = false;\n	var adrift = systemStream(H(\"adrift:\"));\n	if (capital || rnd(&adrift) >= 0.01) {\n		rollStars(seed, capital);\n		rollRegions();\n	}\n	systems[id.x] = System(starCount, regionCount, u32(paired), seed, NONE, ask.y, u32(capital), 0u, S, G);\n	asked[id.x].x = 0u;\n}\n", worlds_default = "const AIR_POINTS = array<i32, 7>(-8, -8, 0, -8, -10, -12, -12);\nconst CLEAN_POINTS = array<i32, 9>(0, -3, -1, 0, -1, -3, -12, 0, 0);\nconst HAZARD_POINTS = array<i32, 8>(-3, -1, -3, -3, -2, -1, -2, -4);\nconst LIQUID_POINTS = array<i32, 14>(-4, -2, -2, -2, 0, 0, 0, 0, 0, -1, -2, -2, 0, 0);\nfn scoreOf(w: World) -> i32 {\n	var s = 10 + select(select(0, 1, w.size >= 9), -1, w.size <= 4);\n	s += select(AIR_POINTS[w.air], CLEAN_POINTS[w.thick], w.thick == 6 || w.air == 2);\n	if (w.air == 2) { for (var i = 0u; i < 8u; i++) { if (((w.haz >> i) & 1u) == 1u) { s += HAZARD_POINTS[i]; } } }\n	s += LIQUID_POINTS[w.liquid];\n	s += select(0, -4, w.kelvin < 253.0 || w.kelvin > 323.0) + select(0, -2, w.coldest < 253.0) + select(0, -2, w.hottest > 323.0);\n	let g = gravityOf(w.mass, w.diameter);\n	s += select(select(select(select(select(select(select(-6, -3, g <= 2.0), -1, g <= 1.4), 0, g <= 1.1), 1, g <= 0.9), -1, g <= 0.7), -2, g <= 0.4), -4, g <= 0.2);\n	s += select(0, -2, w.lock == 2);\n	s -= min(5, i32(floor(min(1e6, (w.heat + w.surge) / 100.0)))) + min(2, i32(floor(min(1e6, w.surge / 5.0))));\n	return s;\n}\nfn surround(cl: ptr<function, u32>, scorched: bool, trojan: bool, home: bool, envelope: f32) {\n	let axis = B.far;\n	let years = B.period;\n	var moonSizes = 0; var facing = 0; var twin = -1;\n	for (var m = 0; m < moonCount; m++) {\n		moonSizes += M[m].size;\n		if (M[m].lock == 3) { facing++; }\n		if (twin < 0 && M[m].diameter > B.diameter * 0.5) { twin = m; }\n	}\n	let zone = zoneOf(sun.lum, axis);\n	let jovian = B.kind == 4;\n	let heat = coreHeat(B.size, density(B.mass, B.diameter), moonSizes, false);\n	var t = mature(cl, B.typ, B.kind, zone, 0.0, heat, B.size);\n	B.material = settleMaterial(B.material, B.mass, B.diameter);\n	var w = B;\n	var spin: Spin;\n	var own = 1u;\n	var settled: World;\n	var glow = 0.0;\n	if (jovian && sun.lum == 0.0) { glow = 100.0 * pow(B.mass / 318.0, 0.4) * pow(sun.age / 4.5, -0.32); }\n	var orbit = Orbit(axis, 0.0, years, scorched, 0.0);\n	var turn = 0;\n	loop {\n		var rng = select(*cl, own, turn == 2);\n		form(&rng, &w, t, axis, turn == 2, home, envelope);\n		if (turn == 0) {\n			turn = 1;\n			let day = rollDay(&rng, select(4, 2, jovian), i32(floor(sun.age / 2.0)));\n			let tilt = rollTilt(&rng);\n			let number = numberOf(axis);\n			var pull = select(select(select(-i32(floor(number * 2.0)), 1, number < 3.0), 4, number < 2.0), 4 + i32(floor(10.0 * (1.0 - number))), number < 1.0);\n			pull += select(select(select(2, 1, sun.mass < 5.0), -1, sun.mass < 1.0), -2, sun.mass < 0.5) - moonSizes - 4;\n			var period = years * 365.25; var lock = 2;\n			if (twin >= 0) { period = M[twin].period; lock = 4; }\n			else if (!jovian && B.size > 0) {\n				for (var m = 0; m < moonCount; m++) {\n					if (M[m].lock != 3) { continue; }\n					let d = M[m].far / B.diameter;\n					var near = select(select(select(select(0, -6, d > 60.0), 1, d < 40.0), 2, d < 20.0), 4, d < 10.0);\n					if (d < 5.0) { near = 5 + i32(ceil((5.0 - d) * 5.0)); }\n					let mine = M[m].size - 10 + near - 2 * (facing - 1);\n					if (mine < pull) { continue; }\n					pull = mine; period = M[m].period; lock = 4;\n				}\n			}\n			spin = settleSpin(&rng, pull + gripOf(B.size, B.ecc, tilt, w.pressure), period * 24.0, lock, day, tilt, twin >= 0);\n			var later = t;\n			if (spin.lock == 2 && B.kind == 2 && t != 11 && t != 22) { later = select(19, 20, zone == 0); }\n			if (later != t) { t = later; *cl = rng; continue; }\n		}\n		if (turn == 1) {\n			if ((spin.lock == 2 || spin.lock == 4) && !trojan && B.ecc > 0.1) { B.ecc = min(B.ecc, eccentric(&rng, stretch())); }\n			orbit.ecc = B.ecc;\n		}\n		w.ecc = B.ecc; w.typ = t; w.tilt = spin.tilt; w.day = spin.day; w.lock = spin.lock; w.pull = spin.pull; w.heat = select(heat, 0.0, jovian);\n		if (turn == 1) {\n			let starAt = axis * (1.0 - B.ecc) * AU_KM;\n			let pulled = sun.mass * EARTHS_PER_SUN;\n			w.surge = 0.0;\n			if (!jovian) {\n				if (w.lock != 2 && pulled > 0.0) { w.surge = surgeOf(w.mass, w.diameter, pulled, starAt); }\n				var faced = -1;\n				if (w.lock == 4) {\n					var best = BIG;\n					for (var m = 0; m < moonCount; m++) { let g = abs(M[m].period - w.day / 24.0); if (g < best) { best = g; faced = m; } }\n				}\n				for (var m = 0; m < moonCount; m++) { if (m != faced) { w.surge += surgeOf(w.mass, w.diameter, M[m].mass, M[m].far * (1.0 - M[m].ecc)); } }\n			}\n			for (var m = 0; m < moonCount; m++) {\n				let c = M[m];\n				var sum = 0.0;\n				if (pulled > 0.0) { sum = surgeOf(c.mass, c.diameter, pulled, starAt); }\n				if (c.lock != 3) { sum += surgeOf(c.mass, c.diameter, w.mass, c.far * (1.0 - c.ecc)); }\n				for (var n = 0; n < moonCount; n++) { if (n != m) { sum += surgeOf(c.mass, c.diameter, M[n].mass, abs(M[n].far - c.far)); } }\n				M[m].surge = sum;\n			}\n		}\n		settled = settle(&rng, w, orbit, glow);\n		if (turn == 2) { break; }\n		*cl = rng;\n		if (settled.typ != 19 || home) { break; }\n		own = create(done(dig(H(\"chlorine:\"), seedOf(B.mass, B.diameter))));\n		if (rnd(&own) >= 0.1) { break; }\n		turn = 2;\n		t = 19;\n	}\n	B = settled;\n	for (var m = 0; m < moonCount; m++) { M[m] = settle(cl, M[m], orbit, 0.0); }\n}\n\nfn isBombarded(body: Body) -> bool {\n	let near = B.far * (1.0 - B.ecc); let far = B.far * (1.0 + B.ecc);\n	var at = systems[body.system].first;\n	for (var step = 0; step < 512 && at != NONE; step++) {\n		let other = bodies[at].belt;\n		if (other != NONE && bodies[at].region == body.region) { if (belts[other].outer >= near && belts[other].inner <= far) { return true; } }\n		at = bodies[at].next;\n	}\n	return false;\n}\nfn thrives(body: Body) -> bool {\n	return B.typ == 9 && B.air == 2 && B.haz == 0u && B.day <= 72.0 && B.kelvin >= 279.0 && B.kelvin <= 303.0 && scoreOf(B) - select(0, 2, isBombarded(body)) > 8;\n}\n\n@compute @workgroup_size(64)\nfn settleWorlds(@builtin(global_invocation_id) id: vec3u) {\n	if (id.x >= atomicLoad(&counters.hosts)) { return; }\n	let leader = i32(counters.list[id.x]);\n	var at = leader;\n	var climates = bodies[leader].climateRng;\n	var ecc = 0.0;\n	for (var step = 0; step < 64 && at != NONE; step++) {\n		let body = bodies[at];\n		if (body.leader != leader) { break; }\n		let here = at;\n		at = body.next;\n		if (body.belt != NONE) { continue; }\n		useBody(body);\n		if (body.trojan != 0) { B.ecc = ecc; }\n		moonCount = body.moonCount;\n		for (var m = 0; m < moonCount; m++) { M[m] = moons[body.firstMoon + m]; }\n		let home = (body.flags & HOME) != 0u;\n		surround(&climates, (body.flags & SCORCHED) != 0u, body.trojan != 0, home, body.envelope);\n		if (here == leader) { ecc = B.ecc; }\n		if (home) {\n			B.life = 10; B.eco = 6;\n			asked[body.system].x = u32(thrives(body));\n		}\n		bodies[here].world = B;\n		for (var m = 0; m < moonCount; m++) { moons[body.firstMoon + m] = M[m]; }\n	}\n}\n", HASHED_TEXT = /\bH\("([^"]+)"\)/g;
function _table$1(e, d) {
	return `const ${e} = array<f32, GASES>(${Array.from(d, (e) => e.toFixed(4)).join(", ")});`;
}
var climates = [
	layout_default,
	random_default,
	planets_default,
	[
		`const GASES = ${GASES.NAMES.length};`,
		_table$1("MOLAR", GASES.MOLAR),
		_table$1("BOILS", GASES.BOILS),
		_table$1("STEEP", GASES.STEEPNESS)
	].join("\n"),
	climate_default,
	spin_default
], PARTS = {
	stars: [
		layout_default,
		random_default,
		pairs_default,
		stars_default
	],
	places: [
		layout_default,
		random_default,
		pairs_default,
		planets_default,
		places_default
	],
	moons: [...climates, moons_default],
	worlds: [...climates, worlds_default]
}, ENTRY = {
	stars: "rollSystems",
	places: "placeBodies",
	moons: "addMoons",
	worlds: "settleWorlds"
};
function source(e) {
	return PARTS[e].join("\n").replace("return bitcast<u32>(diameter) ^ reverseBits(bitcast<u32>(mass));", "return u32(floor(diameter));").replace(HASHED_TEXT, (e, d) => `${RANDOM.hash(d)}u`);
}
const PROGRAM = {
	ENTRY,
	source
};
var STAGES = [
	"stars",
	"places",
	"moons",
	"worlds"
], WORD = 4, GROUP = 64, CAPITAL_BIT = 2 ** 31, TRIES = 32, MOST = 8192, ROOMIER = 1.25, PER_SYSTEM = {
	bodies: 12,
	moons: 24,
	belts: 4
}, LEAST = {
	bodies: 256,
	moons: 512,
	belts: 256
}, BINDINGS = [
	"uniform",
	"storage",
	"storage",
	"storage",
	"storage",
	"storage",
	"storage"
];
async function create(e) {
	let d = e.createBindGroupLayout({ entries: BINDINGS.map((e, d) => ({
		binding: d,
		visibility: GPUShaderStage.COMPUTE,
		buffer: { type: e }
	})) }), f = e.createPipelineLayout({ bindGroupLayouts: [d] }), p = await Promise.all(STAGES.map((d) => e.createComputePipelineAsync({
		layout: f,
		compute: {
			module: e.createShaderModule({ code: PROGRAM.source(d) }),
			entryPoint: PROGRAM.ENTRY[d]
		}
	})));
	return {
		device: e,
		layout: d,
		pipelines: Object.fromEntries(STAGES.map((e, d) => [e, p[d]]))
	};
}
function _roomFor(e) {
	let d = (d) => Math.max(LEAST[d], e * PER_SYSTEM[d]);
	return {
		bodies: d("bodies"),
		moons: d("moons"),
		belts: d("belts")
	};
}
async function _read({ device: e, parts: d }) {
	let f = e.createCommandEncoder(), p = d.map(([d, p]) => {
		let m = e.createBuffer({
			size: Math.max(1, p) * WORD,
			usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
		});
		return p > 0 && f.copyBufferToBuffer(d, 0, m, 0, p * WORD), m;
	});
	return e.queue.submit([f.finish()]), await Promise.all(p.map((e) => e.mapAsync(GPUMapMode.READ))), p.map((e, f) => {
		let p = e.getMappedRange().slice(0, d[f][1] * WORD);
		return e.destroy(), p;
	});
}
async function _run({ generator: e, seed: d, asked: f, searching: p, room: m }) {
	let { device: h, layout: g, pipelines: _ } = e, v = f.length / 2, y = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST, b = (e, d) => h.createBuffer({
		size: e * WORD,
		usage: d
	}), x = b(8, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST), S = [
		x,
		b(f.length, y),
		b(v * LAYOUT.SYSTEM, y),
		b(m.bodies * LAYOUT.BODY, y),
		b(m.moons * LAYOUT.MOON, y),
		b(m.belts * LAYOUT.BELT, y),
		b(LAYOUT.COUNTERS + m.bodies, y)
	], C = b(3, GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST), w = S[6];
	h.queue.writeBuffer(x, 0, Uint32Array.of(v, RANDOM.hash(`galaxy:${RANDOM.seedToNumber(d)}:`), m.bodies, m.moons, m.belts, Number(p))), h.queue.writeBuffer(S[1], 0, f), h.queue.writeBuffer(w, 0, Uint32Array.of(0, 0, 0, 0, 0, 1, 1, 0));
	let E = h.createBindGroup({
		layout: g,
		entries: S.map((e, d) => ({
			binding: d,
			resource: { buffer: e }
		}))
	}), D = h.createCommandEncoder(), k = (e, d) => {
		let f = D.beginComputePass();
		f.setPipeline(_[e]), f.setBindGroup(0, E), d ? f.dispatchWorkgroupsIndirect(C, 0) : f.dispatchWorkgroups(Math.ceil(v / GROUP)), f.end();
	};
	k("stars", !1), k("places", !1), D.copyBufferToBuffer(w, 4 * WORD, C, 0, 3 * WORD), k("moons", !0), k("worlds", !0), h.queue.submit([D.finish()]);
	let [j] = await _read({
		device: h,
		parts: [[w, 4]]
	}), [N, P, I, R] = new Uint32Array(j);
	return C.destroy(), {
		used: {
			bodies: N,
			moons: P,
			belts: I,
			hosts: R
		},
		buffers: S
	};
}
async function _roomy(e) {
	let d = _roomFor(e.asked.length / 2);
	for (;;) {
		let f = await _run({
			...e,
			room: d
		}), { used: p } = f;
		if (p.bodies <= d.bodies && p.moons <= d.moons && p.belts <= d.belts) return f;
		for (let e of f.buffers) e.destroy();
		let m = (e) => Math.max(d[e], Math.ceil(p[e] * ROOMIER));
		d = {
			bodies: m("bodies"),
			moons: m("moons"),
			belts: m("belts")
		};
	}
}
function _pack(e, d) {
	let f = new Uint32Array(e.length * 2);
	return e.forEach(({ system: e, capital: p }, m) => {
		f[m * 2] = p ? e + CAPITAL_BIT : e, f[m * 2 + 1] = d[m];
	}), f;
}
async function _attempts({ generator: e, seed: d, systems: f }) {
	let p = new Uint32Array(f.length), m = f.flatMap(({ capital: e }, d) => e ? [d] : []);
	for (let h = 0; m.length > 0; h += TRIES) {
		let g = m.flatMap((e) => Array.from({ length: TRIES }, (d, f) => ({
			at: e,
			attempt: h + f
		}))), _ = new Uint8Array(g.length);
		for (let p = 0; p < g.length; p += MOST) {
			let m = g.slice(p, p + MOST), h = _pack(m.map(({ at: e }) => f[e]), Uint32Array.from(m, ({ attempt: e }) => e)), { buffers: v } = await _roomy({
				generator: e,
				seed: d,
				asked: h,
				searching: !0
			}), [y] = await _read({
				device: e.device,
				parts: [[v[1], h.length]]
			});
			for (let e of v) e.destroy();
			let b = new Uint32Array(y);
			for (let e = 0; e < m.length; e++) _[p + e] = b[e * 2];
		}
		let v = /* @__PURE__ */ new Set();
		g.forEach(({ at: e, attempt: d }, f) => {
			_[f] !== 1 || v.has(e) || (p[e] = d, v.add(e));
		}), m = m.filter((e) => !v.has(e));
	}
	return p;
}
async function generate({ generator: e, seed: d, systems: f }) {
	let { used: p, buffers: m } = await _roomy({
		generator: e,
		seed: d,
		asked: _pack(f, await _attempts({
			generator: e,
			seed: d,
			systems: f
		})),
		searching: !1
	}), [h, g, _, v] = await _read({
		device: e.device,
		parts: [
			[m[2], f.length * LAYOUT.SYSTEM],
			[m[3], p.bodies * LAYOUT.BODY],
			[m[4], p.moons * LAYOUT.MOON],
			[m[5], p.belts * LAYOUT.BELT]
		]
	});
	for (let e of m) e.destroy();
	return {
		count: f.length,
		systems: h,
		bodies: g,
		moons: _,
		belts: v
	};
}
const GENERATOR = {
	MOST,
	create,
	generate
};
var NONE = -1, ENDLESS = 1e29, CONDITIONS = {
	material: [3, Uint8Array],
	tilt: [6, Float32Array],
	day: [7, Float32Array],
	lock: [8, Uint8Array],
	pull: [9, Int8Array],
	air: [10, Uint8Array],
	thickness: [11, Uint8Array],
	oddity: [12, Uint8Array],
	hazards: [13, Uint8Array],
	pressure: [14, Float32Array],
	chemistry: [15, Uint8Array],
	liquid: [16, Uint8Array],
	water: [17, Float32Array],
	albedo: [18, Float32Array],
	greenhouse: [19, Float32Array],
	heat: [20, Float32Array],
	surge: [21, Float32Array],
	kelvin: [22, Float32Array],
	hottest: [23, Float32Array],
	coldest: [24, Float32Array],
	life: [25, Uint8Array],
	luck: [26, Uint8Array],
	ecology: [27, Uint8Array]
}, BODY = {
	...CONDITIONS,
	kind: [0, Uint8Array],
	type: [1, Uint8Array],
	size: [2, Int8Array],
	diameter: [4, Float64Array],
	mass: [5, Float64Array],
	eccentricity: [28, Float64Array],
	inclination: [29, Float64Array],
	axis: [30, Float64Array],
	years: [31, Float64Array],
	trojanAngle: [37, Int8Array],
	age: [45, Float64Array]
}, MOON = {
	...CONDITIONS,
	kind: [0, Uint8Array],
	type: [1, Uint8Array],
	size: [2, Int8Array],
	diameter: [4, Float64Array],
	mass: [5, Float64Array],
	eccentricity: [28, Float64Array],
	inclination: [29, Float64Array],
	distance: [30, Float64Array],
	days: [31, Float64Array]
}, STAR = {
	parent: [0, Int8Array],
	role: [1, Uint8Array],
	spectral: [2, Uint8Array],
	luminosityClass: [3, Uint8Array],
	subtype: [4, Uint8Array],
	mass: [5, Float64Array],
	diameter: [6, Float64Array],
	temperature: [7, Float64Array],
	luminosity: [8, Float64Array],
	age: [9, Float64Array],
	cleared: [10, Float64Array],
	axis: [11, Float64Array],
	eccentricity: [12, Float64Array],
	inclination: [13, Float64Array],
	years: [14, Float64Array]
}, BELT = {
	inner: [0, Float64Array],
	outer: [1, Float64Array],
	metal: [2, Uint8Array],
	stone: [3, Uint8Array],
	carbon: [4, Uint8Array],
	ice: [5, Uint8Array],
	bulk: [6, Uint8Array],
	richness: [7, Uint8Array]
};
function _isReal(e) {
	return e.BYTES_PER_ELEMENT >= 4;
}
function _table({ columns: e, buffer: d, rows: f, words: p }) {
	let m = new Int32Array(d), h = new Float32Array(d), g = Object.entries(e);
	return Object.fromEntries(g.map(([e, [d, g]]) => {
		let _ = new g(f.length), v = _isReal(_) ? h : m;
		for (let e = 0; e < f.length; e++) _[e] = v[f[e] * p + d];
		return [e, _];
	}));
}
function _endless(e) {
	for (let d = 0; d < e.length; d++) e[d] > ENDLESS && (e[d] = Infinity);
}
function stars({ batch: e, at: d }) {
	let f = new Int32Array(e.systems)[d * LAYOUT.SYSTEM];
	return {
		count: f,
		..._table({
			columns: STAR,
			buffer: e.systems.slice((d * LAYOUT.SYSTEM + LAYOUT.STARS) * 4, (d * LAYOUT.SYSTEM + LAYOUT.REGIONS) * 4),
			rows: Array.from({ length: f }, (e, d) => d),
			words: LAYOUT.STAR
		})
	};
}
function system({ batch: e, at: d }) {
	let f = new Int32Array(e.systems, d * LAYOUT.SYSTEM * 4, LAYOUT.SYSTEM), p = new Int32Array(e.bodies), m = [];
	for (let e = f[4]; e !== NONE; e = p[e * LAYOUT.BODY + 32]) m.push(e);
	let h = new Map(m.map((e, d) => [e, d])), g = (e, d) => p[e * LAYOUT.BODY + d], _ = m.flatMap((e, d) => g(e, 40) === NONE ? [] : [{
		body: d,
		belt: g(e, 40)
	}]), v = m.flatMap((e, d) => Array.from({ length: g(e, 39) }, (f, p) => ({
		body: d,
		moon: g(e, 38) + p
	}))), y = {
		count: m.length,
		center: Int8Array.from(m, (e) => f[0] === 0 ? 0 : f[LAYOUT.REGIONS + g(e, 35) * LAYOUT.REGION]),
		sharedWith: Int16Array.from(m, (e) => h.get(g(e, 36)) ?? NONE),
		..._table({
			columns: BODY,
			buffer: e.bodies,
			rows: m,
			words: LAYOUT.BODY
		})
	};
	return _endless(y.axis), _endless(y.years), {
		stars: stars({
			batch: e,
			at: d
		}),
		bodies: y,
		belts: {
			count: _.length,
			body: Uint16Array.from(_, ({ body: e }) => e),
			..._table({
				columns: BELT,
				buffer: e.belts,
				rows: _.map(({ belt: e }) => e),
				words: LAYOUT.BELT
			})
		},
		moons: {
			count: v.length,
			body: Uint16Array.from(v, ({ body: e }) => e),
			..._table({
				columns: MOON,
				buffer: e.moons,
				rows: v.map(({ moon: e }) => e),
				words: LAYOUT.MOON
			})
		}
	};
}
const DECODE = {
	stars,
	system
};
async function device() {
	let e = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" }), { maxStorageBufferBindingSize: d, maxBufferSize: f } = e.limits;
	return e.requestDevice({ requiredLimits: {
		maxStorageBufferBindingSize: d,
		maxBufferSize: f
	} });
}
async function compile(e, d = Math.random()) {
	let f = PROGRAM.source;
	PROGRAM.source = (e) => f(e).replace("const BIG: f32 = 1e30;", `const BIG: f32 = ${(1e30 * (1 + d * .01)).toExponential(6)};`);
	let p = {}, m = e.createComputePipelineAsync.bind(e), h = performance.now();
	e.createComputePipelineAsync = async (e) => {
		let d = await m(e);
		return p[e.compute.entryPoint] = performance.now() - h, d;
	};
	let g = await GENERATOR.create(e);
	return PROGRAM.source = f, {
		generator: g,
		times: p
	};
}
var off = (e, d) => e === d ? 0 : Math.abs(e - d) / Math.max(1e-6, Math.abs(e), Math.abs(d));
function differs(e, d) {
	for (let f of [
		"stars",
		"bodies",
		"belts",
		"moons"
	]) {
		if (e[f].count !== d[f].count) return `${f}.count`;
		for (let p of Object.keys(d[f])) if (p !== "count") {
			for (let m = 0; m < e[f].count; m++) if (off(e[f][p][m], d[f][p][m]) > .002 && Math.abs(e[f][p][m] - d[f][p][m]) > 1e-4) return `${f}.${p}`;
		}
	}
	return "";
}
async function compare(e, d, f, p = 0) {
	let m = {}, h = 0, g = Array.from({ length: d }, (e, d) => ({
		system: p + d,
		capital: f
	})), _ = await GENERATOR.generate({
		generator: e,
		seed: "12345",
		systems: g
	});
	return g.forEach((e, d) => {
		let f = differs(SYSTEM.generate({
			seed: "12345",
			...e
		}), DECODE.system({
			batch: _,
			at: d
		}));
		f ? m[f] = (m[f] ?? 0) + 1 : h++;
	}), {
		n: d,
		same: h,
		why: m
	};
}
async function time(e, d, f, p = 50) {
	let m = performance.now(), h = 0;
	for (let m = 0; m < d; m += f) {
		let g = await GENERATOR.generate({
			generator: e,
			seed: "12345",
			systems: Array.from({ length: Math.min(f, d - m) }, (e, d) => ({
				system: m + d,
				capital: p > 0 && (m + d) % p === 0
			}))
		});
		h += g.systems.byteLength + g.bodies.byteLength + g.moons.byteLength + g.belts.byteLength;
	}
	return {
		total: d,
		size: f,
		ms: performance.now() - m,
		mb: h / 1e6
	};
}
globalThis.CHECK = {
	device,
	compile,
	compare,
	time,
	GENERATOR,
	DECODE
};
