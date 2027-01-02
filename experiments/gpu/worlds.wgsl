struct Region { center: i32, host: i32, inner: f32, outer: f32, mass: f32, lum: f32 }
var<private> G: array<Region, 9>;
var<private> regionCount: i32;
var<private> paired: bool;
var<private> around: i32;

struct Slot { number: f32, spread: f32, kind: i32, anomaly: i32, trojans: i32 }
var<private> L: array<Slot, 32>;
var<private> slotCount: i32;
var<private> bandFrom: array<f32, 7>;
var<private> bandTo: array<f32, 7>;
var<private> bandCount: i32;

struct World {
	kind: i32, typ: i32, size: i32, material: i32,
	diameter: f32, mass: f32, tilt: f32, day: f32,
	lock: i32, air: i32, thick: i32, odd: i32,
	haz: u32, pressure: f32, chem: i32, liquid: i32,
	water: f32, albedo: f32, green: f32, heat: f32,
	surge: f32, kelvin: f32, hottest: f32, coldest: f32,
	life: i32, eco: i32, dist: f32, ecc: f32, days: f32,
}
struct Sun { lum: f32, mass: f32, age: f32, sp: i32, irradiated: bool }
var<private> sun: Sun;
var<private> B: World;
var<private> M: array<World, 18>;
var<private> moonCount: i32;

struct Mark { row: u32, moons: u32, near: f32, far: f32 }
var<private> marks: array<Mark, 40>;
var<private> markCount: i32;
var<private> beltFrom: array<f32, 12>;
var<private> beltTo: array<f32, 12>;
var<private> beltCount: i32;
var<private> rowCount: u32;
var<private> home: u32;

fn aroundOf(h0: u32) -> u32 {
	var h = h0;
	if (paired) {
		if (around < 0) { h = ch(ch(ch(ch(ch(ch(ch(h, 98u), 105u), 110u), 97u), 114u), 121u), 58u); return ch(h, 48u); }
		h = ch(ch(ch(ch(ch(h, 115u), 116u), 97u), 114u), 58u);
	}
	return dig(h, u32(around));
}
fn systemStream(h: u32) -> u32 { return create(done(sd(h))); }
fn regionStream(h: u32) -> u32 { return create(done(aroundOf(ch(sd(h), 58u)))); }
fn slotStream(h: u32, slot: i32) -> u32 { return regionStream(ch(dig(h, u32(slot)), 58u)); }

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
			addRegion(Region(s, s, S[s].cleared, select(min(limit, top - reach * other / mass), limit, wide), S[s].mass, S[s].lum));
		}
		let part = min(S[0].mass, S[1].mass) / mass;
		let e = S[1].ecc;
		var inner = BIG;
		if (part >= 0.1 && part <= 0.5 && e <= 0.7) {
			inner = S[1].axis * (1.6 + 5.1 * e - 2.22 * e * e + 4.12 * part - 4.27 * e * part - 5.09 * part * part + 4.61 * e * e * part * part);
		}
		inner = max(inner, max(reach * S[1].mass / mass + S[0].cleared, reach * S[0].mass / mass + S[1].cleared));
		addRegion(Region(-1, 0, inner, top, mass, S[0].lum + S[1].lum));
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
		addRegion(Region(s, s, S[s].cleared, ceilingOf(s), S[s].mass, pairLum(s)));
	}
}

const GIANTS = array<i32, 14>(1, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 6);
const BELTS = array<i32, 13>(1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3);
fn rollCounts() -> vec3i {
	var r = systemStream(H("world-type-counts:"));
	let sp = S[0].sp;
	let dead = sp >= 10;
	var remnants = 0; var neutron = false; var hole = false;
	for (var s = 0; s < starCount; s++) { if (S[s].sp >= 10) { remnants++; } neutron = neutron || S[s].sp == 11; hole = hole || S[s].sp == 12; }
	if (dead) {
		let roll = two(&r);
		let modifier = select(0, -2, remnants >= 2) + select(0, -2, neutron) + select(0, -4, hole);
		if (!(roll == 12 || roll + modifier >= 8)) { return vec3i(0); }
	}
	var giants = 0;
	if (two(&r) < select(10, 6, dead)) {
		var roll = two(&r) - remnants;
		if (starCount == 1 && S[0].lc == 5) { roll += 1; }
		if (dead || (sp >= 7 && sp <= 9)) { roll -= 2; }
		if (starCount >= 4) { roll -= 1; }
		giants = GIANTS[clamp(roll, 0, 13)];
	}
	var belts = 0;
	if (two(&r) >= select(8, 6, dead)) {
		var roll = two(&r) + remnants;
		if (giants > 0) { roll += 1; }
		if (dead) { roll += 1; }
		if (starCount >= 2) { roll += 1; }
		belts = BELTS[clamp(roll, 0, 12)];
	}
	var base = d6(&r);
	if (!dead) { base += d6(&r); }
	base -= 2 + remnants;
	let extra = d3(&r);
	return vec3i(giants, belts, select(base + extra - 1, extra + 2, base < 3));
}

const LUM_MOD = array<i32, 10>(3, 3, 3, 2, 1, 0, -1, 0, 0, 0);
fn rollBands(star: i32) {
	bandCount = 0;
	if (paired) { return; }
	var order: array<i32, 8>; var n = 0;
	for (var o = 0; o < starCount; o++) {
		if (S[o].parent != star) { continue; }
		let near = S[o].axis * (1.0 - S[o].ecc);
		var at = n;
		while (at > 0 && S[order[at - 1]].axis * (1.0 - S[order[at - 1]].ecc) > near) { order[at] = order[at - 1]; at--; }
		order[at] = o; n++;
	}
	for (var i = 0; i < n; i++) {
		let o = order[i];
		let near = S[o].axis * (1.0 - S[o].ecc);
		let far = S[o].axis * (1.0 + S[o].ecc);
		if (bandCount > 0 && near <= bandTo[bandCount - 1] * 1.02) { bandTo[bandCount - 1] = max(bandTo[bandCount - 1], far); }
		else { bandFrom[bandCount] = near; bandTo[bandCount] = far; bandCount++; }
	}
}
fn walk(r: ptr<function, u32>, first: i32, steps: i32, start: f32, spread0: f32, direction: f32, limit: f32) {
	if (steps <= 0) { return; }
	var shrink = 1.0;
	for (var attempt = 0; attempt < 6; attempt++) {
		var spread = spread0 * shrink;
		shrink *= 0.7;
		var number = start;
		var fits = true;
		for (var s = first; s < first + steps; s++) {
			number += direction * (spread + (f32(two(r) - 7) / 10.0) * spread);
			for (var z = 0; z < bandCount; z++) {
				let from_ = numberOf(bandFrom[z]); let to = numberOf(bandTo[z]);
				if (number <= from_ || number >= to) { continue; }
				number = select(from_, to, direction > 0.0);
				spread += to - from_;
			}
			if (direction * (number - limit) > 0.00002) { fits = false; break; }
			L[s].number = number; L[s].spread = spread;
		}
		if (fits) { return; }
	}
	let even = abs(limit - start) / f32(steps + 1);
	for (var s = 0; s < steps; s++) { L[first + s].number = start + direction * even * f32(s + 1); L[first + s].spread = even; }
}
fn rollSlots(region: i32, giants: i32, belts: i32, rocky: i32, anomalies: vec3i) {
	let g = G[region];
	let filled = giants + belts + rocky;
	var empty = 0;
	if (filled > 1) { var e = regionStream(H("empty-orbits:")); empty = max(0, two(&e) - 9); }
	let total = filled + empty;
	slotCount = total;
	for (var s = 0; s < 32; s++) { L[s] = Slot(0.0, 0.0, 0, 0, 0); }
	let low = numberOf(g.inner); let high = numberOf(g.outer);
	rollBands(g.host);
	var r = regionStream(H("orbit-placement:"));
	var skip = -1;
	if (total > 0) {
		var modifier = -4 - (starCount - 1) + LUM_MOD[S[g.host].lc];
		modifier += select(0, 1, total >= 6) + select(0, 1, total >= 10) + select(0, 1, total >= 13) + select(0, 1, total >= 16) + select(0, 1, total >= 18) + select(0, 1, total >= 21);
		if (epistellarOf(g.host) >= 0) { modifier -= 2; }
		if (S[g.host].sp >= 10) { modifier -= 2; }
		var b = regionStream(H("baseline-number:"));
		let index = two(&b) + modifier;
		var o = regionStream(H("baseline-orbit:"));
		let habitable = numberOf(sqrt(g.lum));
		let roll = f32(two(&o));
		var number: f32;
		let fi = f32(index); let ft = f32(total);
		if (index >= 1 && index <= total) { number = habitable + (roll - 7.0) / select(100.0, 10.0, habitable >= 1.0); }
		else if (index < 1) { number = select(low - fi / 10.0 + (roll - 2.0) / 100.0, habitable - fi + ft + (roll - 2.0) / 10.0, low >= 1.0); }
		else {
			let outside = habitable - fi + ft;
			number = select(habitable + (ft - fi) / 10.0 + (roll - 7.0) / 50.0, outside + (roll - 7.0) / 5.0, outside >= 1.0);
			if (number < 0.0) { number = max(habitable - 0.1, low + ft / 100.0); }
		}
		if (!(number >= low && number <= high)) {
			let inset = abs(f32(two(&o) - 7)) / 10.0;
			number = select(max(low, high - inset), min(high, low + inset), number < low);
		}
		let inside = index >= 1 && index <= total;
		let inward = (number - low) / f32(max(index, 1));
		for (var part = 0; part < 2; part++) {
			if (!inside) {
				if (part == 1) { break; }
				if (index < 1) { walk(&r, 0, total, number, (high - number) / (ft + 1.0), 1.0, high); }
				else { walk(&r, 0, total, low, (number - low) / (ft + 1.0), 1.0, number); }
			} else if (part == 0) {
				walk(&r, 0, index - 1, number, inward, -1.0, low);
				L[index - 1].number = number; L[index - 1].spread = inward;
			} else { walk(&r, index, total - index, number, min(inward, (high - number) / max(1.0, ft - fi)), 1.0, high); }
		}
		if (inside) { skip = index - 1; }
	}
	for (var i = 0; i < 3; i++) {
		let anomaly = anomalies[i];
		if (anomaly == 0 || anomaly == 5) { continue; }
		var number = min(high, max(low, 10.0));
		for (var attempt = 0; attempt < 12; attempt++) {
			let t = two(&r) - 2;
			let n = f32(t) + f32(ri(&r, 0, 10)) / 10.0;
			if (n >= low && n <= high) { number = n; break; }
		}
		var nearest = 0;
		for (var s = 1; s < total; s++) { if (abs(L[s].number - number) < abs(L[nearest].number - number)) { nearest = s; } }
		L[slotCount].number = number;
		L[slotCount].spread = select(L[nearest].spread, 0.0, total == 0);
		L[slotCount].anomaly = anomaly;
		slotCount++;
	}
	for (var i = 0; i < 3; i++) { if (anomalies[i] == 5 && total > 0) { L[ri(&r, 0, total - 1)].trojans++; } }
	for (var k = 1; k < 4; k++) {
		var open = 0u; var left = 0;
		for (var s = 0; s < total; s++) {
			if (L[s].kind == 0 && (k != 1 || (s != skip && L[s].trojans == 0))) { open |= 1u << u32(s); left++; }
		}
		let wanted = select(select(belts, giants, k == 2), empty, k == 1);
		for (var given = 0; given < wanted && left > 0; given++) {
			var at = ri(&r, 0, left - 1);
			var bits = open;
			while (at > 0) { bits &= bits - 1u; at--; }
			let s = countTrailingZeros(bits);
			open &= ~(1u << s);
			left--;
			L[s].kind = k;
		}
	}
	for (var s = 1; s < slotCount; s++) {
		let held = L[s];
		var at = s;
		while (at > 0 && L[at - 1].number > held.number) { L[at] = L[at - 1]; at--; }
		L[at] = held;
	}
}

const MIX_TYPES = array<i32, 110>(
	0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
	1, 4, 5, 0, 0, 1, 0, 0, 0, 0, 2, 1, 0, 0, 0,
	7, 10, 0, 0, 0, 10, 7, 8, 9, 0, 7, 9, 0, 0, 0,
	12, 14, 0, 0, 0, 12, 13, 0, 0, 0, 12, 0, 0, 0, 0,
	15, 16, 0, 0, 0, 15, 0, 0, 0, 0, 15, 0, 0, 0, 0,
	1, 4, 5, 0, 0, 1, 18, 0, 0, 0, 2, 1, 0, 0, 0,
	1, 4, 5, 0, 0, 1, 18, 4, 5, 0, 2, 1, 4, 18, 5,
	7, 8, 9, 0, 0);
const MIX_ODDS = array<i32, 110>(
	1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0,
	15, 2, 1, 0, 0, 1, 0, 0, 0, 0, 5, 1, 0, 0, 0,
	5, 1, 0, 0, 0, 9, 9, 11, 7, 0, 2, 1, 0, 0, 0,
	5, 1, 0, 0, 0, 2, 1, 0, 0, 0, 1, 0, 0, 0, 0,
	5, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0,
	15, 2, 1, 0, 0, 5, 1, 0, 0, 0, 2, 1, 0, 0, 0,
	15, 2, 1, 0, 0, 12, 3, 2, 1, 0, 18, 12, 3, 2, 1,
	1, 1, 1, 0, 0);
fn pick(r: ptr<function, u32>, mix: i32) -> i32 {
	var total = 0;
	for (var i = 0; i < 5; i++) { total += MIX_ODDS[mix * 5 + i]; }
	var roll = rnd(r) * f32(total);
	var at = 0;
	for (var i = 0; i < 5; i++) {
		let odds = MIX_ODDS[mix * 5 + i];
		if (odds == 0) { break; }
		at = i;
		roll -= f32(odds);
		if (roll <= 0.0) { break; }
	}
	return MIX_TYPES[mix * 5 + at];
}
fn rollType(r: ptr<function, u32>, zone: i32, k: i32, scorched: bool) -> i32 {
	if (!scorched) { return pick(r, k * 3 + zone); }
	return select(select(select(select(16, 14, k == 3), 11, k == 2), 6, k == 1), 0, k == 0);
}
fn minKm(size: i32) -> f32 {
	if (size == 0) { return 400.0; }
	if (size == 1) { return 1000.0; }
	if (size == 2) { return 2800.0; }
	if (size < 16) { return f32(4000 + (size - 3) * 1600); }
	return 12742.0 * select(select(8.0, 6.0, size == 17), 2.0, size == 16);
}
fn maxKm(size: i32) -> f32 {
	if (size == 0) { return 800.0; }
	if (size == 1) { return 2000.0; }
	if (size == 2) { return 3600.0; }
	if (size < 16) { return f32(5600 + (size - 3) * 1600); }
	return 12742.0 * select(select(18.0, 12.0, size == 17), 6.0, size == 16);
}
fn volume(diameter: f32) -> f32 { let e = diameter / 12742.0; return e * e * e; }
fn density(mass: f32, diameter: f32) -> f32 { return mass / volume(diameter); }
fn gravityOf(mass: f32, diameter: f32) -> f32 { let e = diameter / 12742.0; return mass / (e * e); }
fn kindOf(size: i32) -> i32 { return select(select(select(select(4, 3, size <= 15), 2, size <= 10), 1, size <= 4), 0, size < 0); }
fn seedOf(mass: f32, diameter: f32) -> u32 { return u32(floor(select(diameter * 97.0 + mass * 1e6, diameter, EVEN))); }
const DENSE_BASE = array<f32, 6>(0.03, 0.18, 0.5, 0.82, 1.15, 1.5);
const DENSE_STEP = array<f32, 6>(0.03, 0.029, 0.03, 0.03, 0.03, 0.05);
struct Ground { material: i32, density: f32 }
fn rollGround(r: ptr<function, u32>, size: i32, axis: f32) -> Ground {
	if (size >= 16) { return Ground(6, uni(r, 0.08, 0.35)); }
	let beyond = numberOf(axis) - numberOf(sqrt(sun.lum));
	var roll = two(r) + select(-1 - i32(floor(beyond + 0.00002)), 1, beyond <= 0.00002);
	if (size <= 4) { roll -= 1; } else if (size >= 10) { roll += 3; } else if (size >= 6) { roll += 1; }
	if (sun.age > 10.0) { roll -= 1; }
	let m = select(select(select(select(select(5, 4, roll <= 14), 3, roll <= 11), 2, roll <= 6), 1, roll <= 2), 0, roll <= -4);
	return Ground(m, DENSE_BASE[m] + DENSE_STEP[m] * f32(two(r) - 2));
}
struct Planet { typ: i32, diameter: f32, mass: f32, material: i32 }
fn rollPlanet(r: ptr<function, u32>, k: i32, size: i32, fixedType: i32, scorched: bool, axis: f32) -> Planet {
	if (k == 0) { return Planet(0, 0.0, 0.0, 2); }
	var t = fixedType;
	if (t < 0) { t = rollType(r, zoneOf(sun.lum, axis), k, scorched); }
	var part = rnd(r);
	if (size == 16) { part = pow(part, 2.4); }
	let diameter = minKm(size) + (maxKm(size) - minKm(size)) * part;
	let ground = rollGround(r, size, axis);
	return Planet(t, diameter, ground.density * volume(diameter), ground.material);
}
fn rollSize(r: ptr<function, u32>, k: i32) -> i32 {
	if (k == 4) { return 16 + wpick3(r, vec3f(3.0, 2.0, 1.0)); }
	return ri(r, select(select(select(-1, 11, k == 3), 5, k == 2), 0, k == 1), select(select(select(-1, 15, k == 3), 10, k == 2), 4, k == 1));
}
fn rockyKind(r: ptr<function, u32>, zone: i32) -> i32 { return 1 + wpick3(r, vec3f(2.0, select(2.0, 3.0, zone == 1), 1.0)); }
