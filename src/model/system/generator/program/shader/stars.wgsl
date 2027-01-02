const MASSES = array<f32, 110>(
	200, 80, 60, 30, 20, 15, 13, 12, 12, 13, 14, 18, 20, 25, 30,
	150, 60, 40, 25, 15, 13, 12, 10, 10, 11, 12, 13, 15, 20, 25,
	130, 40, 30, 20, 14, 11, 10, 8, 8, 10, 10, 12, 14, 16, 18,
	110, 30, 20, 10, 8, 6, 4, 3, 2.5, 2.4, 1.1, 1.5, 1.8, 2.4, 8,
	20, 20, 20, 10, 4, 2.3, 2, 1.5, 1.7, 1.2, 1.5, 1.5, 1.5, 1.5, 1.5,
	90, 60, 18, 5, 2.2, 1.8, 1.5, 1.3, 1.08, 0.9, 0.8, 0.7, 0.5, 0.16, 0.08, 0.06, 0.05, 0.04, 0.025, 0.013,
	2, 1.5, 0.5, 0.4, 0.4, 0.5, 0.6, 0.7, 0.8, 0.7, 0.6, 0.5, 0.4, 0.12, 0.075);
const DIAMETERS = array<f32, 110>(
	25, 22, 20, 60, 120, 180, 210, 280, 330, 360, 420, 600, 900, 1200, 1800,
	24, 20, 14, 25, 50, 75, 85, 115, 135, 150, 180, 260, 380, 600, 800,
	22, 18, 12, 14, 30, 45, 50, 66, 77, 90, 110, 160, 230, 350, 500,
	21, 15, 10, 6, 5, 5, 5, 5, 10, 15, 20, 40, 60, 100, 200,
	8, 8, 8, 5, 4, 3, 3, 2, 3, 4, 6, 6, 6, 6, 6,
	20, 12, 7, 3.5, 2.2, 2, 1.7, 1.5, 1.04, 0.95, 0.9, 0.8, 0.7, 0.2, 0.1, 0.08, 0.09, 0.11, 0.1, 0.1,
	0.18, 0.18, 0.2, 0.5, 0.5, 0.6, 0.6, 0.8, 0.8, 0.7, 0.6, 0.5, 0.4, 0.1, 0.08);
const CLEARS = array<f32, 105>(
	0.63, 0.55, 0.5, 1.67, 3.34, 4.17, 4.42, 5, 5.21, 5.34, 5.59, 6.17, 6.8, 7.2, 7.8,
	0.6, 0.5, 0.35, 0.63, 1.4, 2.17, 2.5, 3.25, 3.59, 3.84, 4.17, 4.84, 5.42, 6.17, 6.59,
	0.55, 0.45, 0.3, 0.35, 0.75, 1.17, 1.33, 1.87, 2.24, 2.67, 3.17, 4, 4.59, 5.3, 5.92,
	0.53, 0.38, 0.25, 0.15, 0.13, 0.13, 0.13, 0.13, 0.25, 0.38, 0.5, 1, 1.68, 3, 4.34,
	0.2, 0.2, 0.2, 0.13, 0.1, 0.07, 0.07, 0.06, 0.07, 0.1, 0.15, 0.15, 0.15, 0.15, 0.15,
	0.5, 0.3, 0.18, 0.09, 0.06, 0.05, 0.04, 0.03, 0.03, 0.02, 0.02, 0.02, 0.02, 0.01, 0.01,
	0.01, 0.01, 0.01, 0.01, 0.015, 0.015, 0.015, 0.015, 0.02, 0.02, 0.02, 0.01, 0.01, 0.01, 0.01);
const HEATS = array<f32, 20>(50000, 40000, 30000, 15000, 10000, 8000, 7500, 6500, 5920, 5600, 5200, 4400, 3700, 3000, 2400, 1850, 1300, 900, 550, 300);

struct Kind { sp: i32, lc: i32, sub: i32, fixed: f32, part: f32 }

fn placeIn(sp: i32, sub: i32, length: i32) -> vec2f {
	let p = f32(2 * sp) + f32(2 * sub) / 9.0;
	let low = clamp(i32(floor(p)), 0, length - 2);
	return vec2f(f32(low), p - f32(low));
}
fn massOfKind(k: Kind, lc: i32) -> f32 {
	let p = placeIn(k.sp, k.sub, select(15, 20, lc == 5));
	let at = i32(p.x) + lc * 15 + select(0, 5, lc == 6);
	return MASSES[at] + (MASSES[at + 1] - MASSES[at]) * p.y;
}
fn diameterOfKind(k: Kind) -> f32 {
	let p = placeIn(k.sp, k.sub, select(15, 20, k.lc == 5));
	let at = i32(p.x) + k.lc * 15 + select(0, 5, k.lc == 6);
	return DIAMETERS[at] + (DIAMETERS[at + 1] - DIAMETERS[at]) * p.y;
}
fn clearedOfKind(k: Kind) -> f32 {
	if (k.sp >= 10) { return 0.001; }
	if (k.sp >= 7) { return 0.005; }
	let p = placeIn(k.sp, k.sub, 15);
	let at = i32(p.x) + k.lc * 15;
	return CLEARS[at] + (CLEARS[at + 1] - CLEARS[at]) * p.y;
}
fn heatOfKind(k: Kind) -> f32 {
	let p = placeIn(k.sp, k.sub, 20);
	let at = i32(p.x);
	return HEATS[at] + (HEATS[at + 1] - HEATS[at]) * p.y;
}
fn kind(sp: i32, lc: i32, sub: i32) -> Kind { return Kind(sp, lc, sub, 0.0, 1.0); }
fn brownDwarf(r: ptr<function, u32>) -> Kind { let sp = ri(r, 7, 9); return kind(sp, 5, ri(r, 0, 9)); }
fn remnantKind(r: ptr<function, u32>, sp: i32) -> Kind {
	var lc = 5;
	if (sp == 11) { lc = 7 + wpick3(r, vec3f(75.0, 20.0, 5.0)); }
	return kind(sp, lc, ri(r, 0, 9));
}
fn spectrum(r: ptr<function, u32>) -> Kind {
	var result = two(r);
	var lc = 5;
	if (result <= 3) {
		result = two(r) + 2;
		let roll = two(r);
		if (roll <= 5) { lc = 6; }
		else if (roll <= 8) { lc = 4; }
		else if (roll <= 10) { lc = 3; }
		else {
			let giant = two(r);
			lc = select(select(select(0, 1, giant == 11), 2, giant <= 10), 3, giant <= 8);
		}
	}
	if (result <= 6 && (lc == 4 || lc == 3)) { result += 5; }
	var sp = 4;
	if (result <= 6) { sp = 6; }
	else if (result <= 8) { sp = 5; }
	else if (result == 11) { sp = select(3, 4, lc == 6); }
	else if (result == 12) {
		let roll = two(r);
		if (roll <= 9 && lc != 6) { sp = 2; }
		else { sp = select(0, 1, roll <= 11 || lc == 4); }
	}
	var sub = ri(r, 0, 9);
	if (sp == 5 && sub > 4) { sub -= 5; }
	return kind(sp, lc, sub);
}
const WIDE = array<i32, 11>(0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4);
const CLOSE = array<i32, 11>(0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4);
const DEAD_WAYS = array<i32, 11>(0, 0, 1, 1, 1, 1, 1, 2, 2, 4, 4);

fn lesser(r: ptr<function, u32>, p: Star) -> Kind {
	if (p.sp == 10) { return brownDwarf(r); }
	if (p.sp > 10) { return remnantKind(r, p.sp - 1); }
	let sub = ri(r, 0, 9);
	if (p.sp == 6 && sub > p.sub) { return brownDwarf(r); }
	return kind(min(p.sp + 1, 6), select(p.lc, 5, p.lc == 4), sub);
}
fn companion(r: ptr<function, u32>, p: Star, close: bool) -> Kind {
	var k = kind(p.sp, p.lc, p.sub);
	var wantLesser = false;
	var way = 3;
	let dead = p.sp >= 10;
	if (p.sp < 7 || dead) {
		let modifier = select(0, -1, p.lc == 3 || p.lc == 4);
		let at = clamp(two(r) + modifier - 2, 0, 10);
		way = WIDE[at];
		if (dead) { way = DEAD_WAYS[at]; } else if (close) { way = CLOSE[at]; }
		if (way == 0) {
			let other = clamp(two(r) + modifier - 2, 0, 10);
			if (other >= 6) { k = brownDwarf(r); } else { k = remnantKind(r, select(10, 11, other == 0)); }
		}
	}
	if (way == 1) {
		k = spectrum(r);
		wantLesser = !dead && (k.sp < p.sp || (k.sp == p.sp && k.sub < p.sub) || massOfKind(k, k.lc) > p.mass);
	} else if (way == 2) { wantLesser = true; }
	else if (way == 3) {
		let step = d6(r);
		if (dead) { k.fixed = max(p.mass * (1.0 - f32(step) / 10.0), select(select(2.2, 1.1, p.sp == 11), 0.11, p.sp == 10)); }
		else {
			k.sub = p.sub + step;
			if (k.sub > 9) { k.sub -= 10; k.sp = min(k.sp + 1, select(6, 9, p.sp >= 7)); }
		}
	} else if (way == 4) {
		let part = 1.0 - f32(d6(r) - 1) / 100.0;
		if (dead) { k.fixed = p.mass * part; } else { k.part = part; }
	}
	var tries = select(0, -1, wantLesser);
	loop {
		if (tries >= 0) {
			if (dead) { return k; }
			if (tries == 4) { break; }
			if (k.sp > 6 || massOfKind(k, k.lc) * k.part <= p.mass) { return k; }
		}
		k = lesser(r, p);
		tries++;
	}
	return brownDwarf(r);
}
fn capAge(r: ptr<function, u32>, age: f32) -> f32 { if (age > 14.0) { return uni(r, 13.0, 14.0); } return age; }
fn sinceDeath(r: ptr<function, u32>, mass: f32) -> f32 {
	let a = f32(d6(r)) * 2.0;
	let b = d3(r); let c = d3(r);
	return a + f32(b + c) * mass - 2.0 + share(r);
}
fn lifespanOf(mass: f32) -> f32 { return 10.0 / pow(max(mass, 1e-6), 2.5); }

fn rollStar(r: ptr<function, u32>, star: i32, sunlike: bool) {
	var s = S[star];
	let alone = s.parent < 0;
	var p: Star;
	if (!alone) { p = S[s.parent]; }
	var k: Kind;
	if (alone && sunlike) {
		k = kind(3 + wpick3(r, vec3f(2.0, 4.0, 3.0)), 5, 0);
		k.sub = ri(r, 0, 9);
		if (k.sp == 5 && k.sub > 4) { k.sub -= 5; }
	} else if (alone) {
		k = spectrum(r);
		if (rnd(r) > 0.95) {
			var roll = rnd(r) * 0.8;
			var odds = array<f32, 6>(0.1 / 3.0, 0.1 / 3.0, 0.1 / 3.0, 0.5, 0.1, 0.1);
			var at = 0;
			for (; at < 5; at++) { roll -= odds[at]; if (roll <= 0.0) { break; } }
			k = remnantKind(r, 7 + at);
		}
	} else { k = companion(r, p, s.role == 1); }
	if (k.sp == 9 && k.sub > 5) { k.sub = ri(r, 0, 5); }
	let dead = k.sp >= 10;
	var mass = k.fixed;
	if (mass == 0.0) {
		if (!dead) { mass = massOfKind(k, k.lc) * k.part; }
		else if (k.sp == 12) {
			mass = 1.1;
			var rolls = 0;
			loop { let roll = d6(r); mass += f32(roll); rolls++; if (roll != 6) { break; } }
			for (var i = 0; i < rolls; i++) { mass += f32(ri(r, 1, 10)) / 10.0 + select(0.0, 1.1, i > 0); }
		} else if (k.sp == 10) {
			let a = f32(two(r) - 1) / 10.0;
			mass = min(a + f32(ri(r, 1, 10)) / 100.0, select(p.mass * 0.9, BIG, alone));
		} else {
			let roll = d6(r);
			mass = 1.0 + f32(roll) / 10.0;
			if (roll == 6) { mass += f32(d6(r) - 1) / 10.0; }
		}
	}
	var temperature = 0.0;
	var diameter: f32;
	if (!dead) { temperature = heatOfKind(k); diameter = diameterOfKind(k) * k.part; }
	else {
		if (k.sp != 12) { temperature = f32(ri(r, 1000, 40000)) * mass / 0.6; }
		if (k.sp == 10) { diameter = 0.01 / mass; }
		else if (k.sp == 11) { diameter = f32(19 + d6(r)) / 1.4e6; }
		else { diameter = 4.2185714 * mass * uni(r, 0.75, 1.25); }
	}
	s.sp = k.sp; s.lc = k.lc; s.sub = k.sub; s.mass = mass; s.diameter = diameter; s.temperature = temperature;
	if (k.sp == 12) { s.lum = uni(r, 0.01, 10.0); }
	else { let t = temperature / 5772.0; s.lum = diameter * diameter * t * t * t * t; }
	s.cleared = max(clearedOfKind(k), diameter * SUN_RADIUS_AU);
	var age: f32;
	if (alone) {
		age = f32(d6(r)) * 2.0;
		age += f32(d3(r)) - 2.0;
		age += share(r);
		if (sunlike) { age = uni(r, 3.0, min(8.0, lifespanOf(massOfKind(k, 5)))); }
		else if (dead) { age += sinceDeath(r, mass); }
		else {
			let lifespan = lifespanOf(massOfKind(k, 5));
			if (mass > 0.9) { age = lifespan * share(r); }
			let subgiant = lifespan / (4.0 + massOfKind(k, 4));
			if (k.lc == 4) { age = lifespan + subgiant * share(r); }
			if (k.lc == 3) { age = lifespan + subgiant + (lifespan / (10.0 * mass * mass * mass)) * share(r); }
			if (k.lc == 5 || k.lc == 6) {
				if (rnd(r) < 0.01) {
					if (rnd(r) < 0.25) { let a = ri(r, 1, 10); age = 0.01 / f32(a + ri(r, 1, 10)); }
					else { age = uni(r, 0.01, 0.1); }
				}
			}
		}
		age = capAge(r, age);
	} else if (!dead) { age = p.age; }
	else {
		age = lifespanOf(mass) * share(r);
		age = capAge(r, age + sinceDeath(r, mass));
	}
	s.age = age;
	S[star] = s;
}
fn lobe(a: i32, b: i32) -> f32 {
	let c = cbrt(S[a].mass / S[b].mass);
	return S[a].diameter * SUN_RADIUS_AU / ((0.49 * c * c) / (0.6 * c * c + log(1.0 + c)));
}
fn closestPass(a: i32, b: i32) -> f32 { return max(lobe(a, b), lobe(b, a)); }

fn addStar(r: ptr<function, u32>, parent: i32, role: i32, sunlike: bool) -> i32 {
	let star = starCount;
	starCount++;
	S[star] = Star();
	S[star].parent = parent; S[star].role = role;
	rollStar(r, star, sunlike);
	if (parent < 0) { return star; }
	var number: f32;
	let die = f32(d6(r));
	if (role == 2) { number = max(0.5, die - 1.0); }
	else if (role == 3) { number = die + 5.0; }
	else if (role == 4) { number = die + 11.0; }
	else if (S[parent].lc <= 3) { number = die * numberOf(S[parent].cleared); }
	else { number = die / 10.0 + f32(two(r) - 7) / 100.0; }
	let nested = select(1, 0, S[parent].parent < 0);
	let settled = select(0, 1, number < 1.0 && S[star].age > 1.0);
	let ecc = eccentric(r, 2 + nested - settled);
	S[star].incl = inclination(r);
	S[star].ecc = ecc;
	S[star].axis = max(axisOf(number), max(S[parent].cleared, closestPass(star, parent)) / (1.0 - ecc));
	return star;
}
fn childless(star: i32) -> bool { let sp = S[star].sp; return sp == 9 || sp == 11 || sp == 12; }
fn stablePass(axis: f32, ecc: f32, ratio: f32) -> f32 { return 2.8 * axis * pow(((1.0 + ratio) * (1.0 + ecc)) / sqrt(1.0 - ecc), 0.4); }
fn rollStars(seed: u32, sunlike: bool) {
	var rng = create(seed);
	starCount = 0;
	var target_ = 11;
	var holder = 0;
	for (var step = 0; step < 8; step++) {
		if (step == 0) {
			_ = addStar(&rng, -1, 0, sunlike);
			if (sunlike) { break; }
			let sp = S[0].sp; let lc = S[0].lc;
			if (sp > 6) { target_ = 12; }
			else if (lc < 5 || sp <= 3) { target_ = 10; }
			else if (sp == 6) { target_ = 12; }
			if (childless(0)) { break; }
			continue;
		}
		let close = (step & 1) == 1;
		if (!close) { holder = -1; }
		else if (holder < 0 || childless(holder)) { continue; }
		if (two(&rng) < target_) { continue; }
		let added = addStar(&rng, select(0, holder, close), select(1 + step / 2, 1, close), false);
		if (!close) { holder = added; }
	}
	if (starCount == 3 && isPaired()) {
		let ecc = S[2].ecc;
		let mass = S[0].mass + S[1].mass;
		let reach = S[1].axis * (1.0 + S[1].ecc);
		let gapAt = max(max(stablePass(S[1].axis, ecc, S[2].mass / mass), reach * S[1].mass / mass + closestPass(0, 2)), max(reach * S[0].mass / mass + closestPass(1, 2), S[0].cleared));
		S[2].axis = max(S[2].axis, gapAt / (1.0 - ecc));
	} else {
		var order: array<i32, 8>; var n = 0;
		for (var s = 1; s < starCount; s++) {
			if (S[s].parent != 0) { continue; }
			var at = n;
			while (at > 0 && S[order[at - 1]].axis > S[s].axis) { order[at] = order[at - 1]; at--; }
			order[at] = s; n++;
		}
		for (var i = 1; i < n; i++) {
			let a = order[i - 1]; let b = order[i];
			let ratio = pairMass(b) / (pairMass(0) + pairMass(a));
			S[b].axis = max(S[b].axis, max(stablePass(S[a].axis, S[b].ecc, ratio), S[a].axis * (1.0 + S[a].ecc) / (1.0 - S[b].ecc)));
		}
	}
	for (var s = 1; s < starCount; s++) {
		let p = S[s].parent;
		let mass = select(pairMass(p) + pairMass(s), S[p].mass + S[s].mass, S[s].role == 1);
		let axis = S[s].axis;
		S[s].years = sqrt(axis * axis * axis / mass);
	}
	if (S[0].sp < 10) {
		var oldest = 0.0;
		for (var s = 0; s < starCount; s++) { oldest = max(oldest, S[s].age); }
		for (var s = 0; s < starCount; s++) { if (S[s].sp < 10) { S[s].age = oldest; } }
	}
}

var<private> G: array<Region, 4>;
var<private> regionCount: i32;
var<private> paired: bool;
fn outermostAround(axis: f32, e: f32, part: f32) -> f32 {
	if (part < 0.1 || part > 0.9 || e > 0.8) { return 0.0; }
	return axis * (0.464 - 0.38 * part - 0.631 * e + 0.586 * part * e + 0.15 * e * e - 0.198 * part * e * e);
}
fn limitOf(star: i32, other: i32, gap: f32, ecc: f32) -> f32 {
	let gapAt = gap * (1.0 - ecc);
	return min(gapAt, gapAt * cbrt(pairMass(star) / (3.0 * pairMass(other))) / 3.0);
}
fn ceilingOf(star: i32) -> f32 {
	let parent = S[star].parent;
	let siblings = select(parent, star, parent < 0);
	var top = BIG;
	if (parent >= 0) { top = limitOf(star, parent, S[star].axis, S[star].ecc); }
	for (var o = 1; o < starCount; o++) {
		if (o == star || S[o].parent != siblings || S[o].role == 1) { continue; }
		top = min(top, limitOf(star, o, abs(S[o].axis - S[star].axis), S[o].ecc));
	}
	return top;
}
fn addRegion(g: Region) {
	let outer = min(g.outer, 78700.0);
	if (g.inner < outer) { G[regionCount] = g; G[regionCount].outer = outer; regionCount++; }
}
fn rollRegions() {
	regionCount = 0;
	paired = isPaired();
	if (paired) {
		let mass = S[0].mass + S[1].mass;
		let reach = S[1].axis * (1.0 + S[1].ecc);
		var top = BIG;
		if (starCount == 3) { top = outermostAround(S[2].axis, S[2].ecc, S[2].mass / (mass + S[2].mass)); }
		for (var s = 0; s < starCount; s++) {
			let wide = s == 2;
			let other = select(mass - S[s].mass, mass, wide);
			let orbit = select(1, 2, wide);
			let limit = outermostAround(S[orbit].axis, S[orbit].ecc, other / (S[s].mass + other));
			addRegion(Region(s, s, S[s].cleared, select(min(limit, top - reach * other / mass), limit, wide), S[s].mass, S[s].lum, S[orbit].incl, 0.0));
		}
		let part = min(S[0].mass, S[1].mass) / mass;
		let e = S[1].ecc;
		var inner = BIG;
		if (part >= 0.1 && part <= 0.5 && e <= 0.7) {
			inner = S[1].axis * (1.6 + 5.1 * e - 2.22 * e * e + 4.12 * part - 4.27 * e * part - 5.09 * part * part + 4.61 * e * e * part * part);
		}
		inner = max(inner, max(reach * S[1].mass / mass + S[0].cleared, reach * S[0].mass / mass + S[1].cleared));
		addRegion(Region(-1, 0, inner, top, mass, S[0].lum + S[1].lum, S[1].incl, 0.0));
		return;
	}
	var order: array<i32, 8>; var n = 0;
	for (var s = 0; s < starCount; s++) {
		if (S[s].role == 1) { continue; }
		var at = n;
		while (at > 0 && S[order[at - 1]].axis > S[s].axis) { order[at] = order[at - 1]; at--; }
		order[at] = s; n++;
	}
	for (var i = 0; i < n; i++) {
		let s = order[i];
		addRegion(Region(s, s, S[s].cleared, ceilingOf(s), S[s].mass, pairLum(s), 0.0, 0.0));
	}
}

@compute @workgroup_size(64)
fn rollSystems(@builtin(global_invocation_id) id: vec3u) {
	if (id.x >= job.count) { return; }
	let ask = asked[id.x];
	let capital = (ask.x >> 31u) == 1u;
	let seed = done(dig(job.galaxy, ask.x & PRIME));
	useSeed(seed, 0u);
	starCount = 0;
	regionCount = 0;
	paired = false;
	var adrift = systemStream(H("adrift:"));
	if (capital || rnd(&adrift) >= 0.01) {
		rollStars(seed, capital);
		rollRegions();
	}
	systems[id.x] = System(starCount, regionCount, u32(paired), seed, NONE, ask.y, u32(capital), 0u, S, G);
	asked[id.x].x = 0u;
}
