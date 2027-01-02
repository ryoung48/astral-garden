fn rollTilt(r: ptr<function, u32>) -> f32 {
	let roll = two(r);
	var lo = 144.0; var hi = 180.0;
	if (roll <= 4) { lo = 0.01; hi = 0.1; }
	else if (roll <= 5) { lo = 0.2; hi = 1.2; }
	else if (roll <= 6) { lo = 1.0; hi = 6.0; }
	else if (roll <= 7) { lo = 7.0; hi = 12.0; }
	else if (roll <= 9) { lo = 10.0; hi = 35.0; }
	else {
		let extreme = d6(r);
		if (extreme <= 2) { lo = 20.0; hi = 70.0; } else if (extreme <= 4) { lo = 40.0; hi = 90.0; } else if (extreme <= 5) { lo = 91.0; hi = 126.0; }
	}
	return uni(r, lo, hi);
}
fn rollDay(r: ptr<function, u32>, step: i32, extra: i32) -> f32 {
	var turn = (two(r) - 2) * step + 2 + d6(r) + extra;
	var day = turn;
	while (turn > 40) {
		if (d6(r) < 5) { break; }
		turn = (two(r) - 2) * step + d6(r);
		day += turn;
	}
	return f32(day) * uni(r, 0.95, 1.05);
}
fn gripOf(size: i32, ecc: f32, tilt: f32, pressure: f32) -> i32 {
	var m = (size + 2) / 3;
	if (ecc > 0.1) { m -= i32(floor(ecc * 10.0)); }
	if (tilt > 30.0) { m -= 2; }
	if (tilt >= 60.0 && tilt <= 120.0) { m -= 4; }
	if (tilt >= 80.0 && tilt <= 100.0) { m -= 4; }
	if (pressure > 2.5) { m -= 2; }
	return m + select(select(4, 2, sun.age < 10.0), -2, sun.age < 1.0);
}
struct Spin { day: f32, tilt: f32, lock: i32 }
fn settleSpin(r: ptr<function, u32>, modifier: i32, period: f32, lock: i32, day: f32, tilt: f32, mutual: bool) -> Spin {
	var roll = two(r) + modifier;
	if (!mutual && roll >= 12) { if (two(r) == 12) { roll = two(r); } }
	var upright = tilt;
	if (tilt > 3.0) { upright = f32(two(r)) / 10.0; }
	if (mutual || roll >= 12) { return Spin(period, upright, lock); }
	if (roll == 11) { return Spin(period * 2.0 / 3.0, upright, 1); }
	if (roll == 10) { return Spin(f32(d6(r)) * 240.0, select(tilt, 180.0 - tilt, tilt < 90.0), 0); }
	if (roll == 9) { return Spin(f32(d6(r)) * 120.0, tilt, 0); }
	return Spin(day * select(select(select(select(1.0, 1.5, roll == 5), 2.0, roll == 6), 3.0, roll == 7), 5.0, roll == 8), tilt, 0);
}
fn coreHeat(size: i32, dense: f32, moonSizes: i32, isMoon: bool) -> f32 {
	let stress = f32(size) - sun.age + select(0.0, 1.0, isMoon) + select(select(0.0, -1.0, dense < 0.5), 2.0, dense > 1.0) + f32(moonSizes);
	let f = floor(stress);
	return select(f * f, 0.0, stress < 1.0);
}
fn mature(r: ptr<function, u32>, t: i32, k: i32, zone: i32, tidal: f32, heat: f32) -> i32 {
	let total = heat + tidal;
	if (k == 1 && total > 1000.0) { return 3; }
	let restless = t == 4 || t == 5;
	if ((t == 1 || t == 18) && tidal > 5.0) { return select(4, 5, rnd(r) < 1.0 / 3.0); }
	if (t == 1 && total > 20.0) { return 18; }
	if ((restless || t == 18) && total < 1.0) {
		if (zone == 2) { if (rnd(r) >= 0.5) { return 2; } }
		return 1;
	}
	return select(t, 18, restless && tidal < 1.0);
}
fn settleMaterial(material: i32, mass: f32, diameter: f32) -> i32 {
	if ((material != 2 && material != 3) || sun.sp < 3) { return material; }
	var r = create(done(dig(H("carbon:"), seedOf(mass, diameter))));
	return select(material, 7, rnd(&r) < 0.01);
}
fn surgeOf(mass: f32, diameter: f32, raiser: f32, distance: f32) -> f32 {
	let radius = diameter / 2.0;
	let x = radius / distance;
	return (raiser / mass) * radius * x * x * x * 1000.0;
}

struct Candidate { size: i32, material: i32, range: i32, diameter: f32, mass: f32, rolled: f32, nearest: f32, at: f32 }
var<private> C: array<Candidate, 18>;
fn rollMoons(r: ptr<function, u32>, cl: ptr<function, u32>, axis: f32, scorched: bool, crowded: bool) {
	moonCount = 0;
	let size = B.size;
	var dice = 0; var less = 0;
	if (size > 16) { dice = 4; less = 6; } else if (size > 15) { dice = 3; less = 7; } else if (size > 9) { dice = 2; less = 6; }
	else if (size > 2) { dice = 2; less = 8; } else if (size > 0) { dice = 1; less = 5; }
	var count = 0;
	for (var i = 0; i < dice; i++) { count += d6(r); }
	count = max(0, count - less - select(0, dice, crowded));
	let stable = axis * (1.0 - B.ecc) * KM_AU * cbrt(B.mass / (3.0 * sun.mass * SUN_E)) / 2.0 / B.diameter;
	if (count == 0 || stable <= 2.0) { return; }
	let span = max(0.25, min(stable - 2.0, 200.0 + f32(count)) / 1.1);
	let gap = max(0.6, span * 0.03);
	let dense = density(B.mass, B.diameter);
	let giant = B.kind == 4;
	for (var i = 0; i < count; i++) {
		var wished = 0; var twin = false;
		let first = d6(r);
		if (first > 3) {
			if (first <= 5) { wished = ri(r, 0, 2); }
			else if (!giant) { wished = size - 1 - d6(r); }
			else {
				let roll = d6(r);
				if (roll <= 3) { wished = d6(r); }
				else if (roll <= 5) { wished = two(r) - 2; }
				else {
					wished = two(r) + 4;
					if (wished == 16) {
						if (size == 16) { wished = 15; }
						else if (size == 18) { if (two(r) == 12) { wished = 17; } }
					}
				}
			}
			if (!giant && wished == size - 2) {
				let likeness = two(r);
				if (likeness == 2) { wished = size - 1; twin = true; }
				if (likeness == 12) { wished = size; twin = true; }
			}
			if (!twin) { wished = select(max(0, wished), 0, wished > size); }
		}
		let largest = B.diameter * uni(r, 0.25, 0.5);
		let wanted = uni(r, minKm(wished), maxKm(wished));
		var c: Candidate;
		c.diameter = min(largest, wanted);
		if (twin) { c.diameter = select(wanted, B.diameter * B.diameter / wanted, wanted > B.diameter); }
		c.size = wished;
		while (c.size > 0 && minKm(c.size) > c.diameter) { c.size--; }
		let ground = rollGround(r, c.size, axis);
		c.material = ground.material;
		c.mass = ground.density * volume(c.diameter);
		if (twin && c.mass > B.mass) { c.mass = B.mass * B.mass / c.mass; }
		let roche = cbrt(2.0 * dense / density(c.mass, c.diameter)) / 2.0;
		let roll = d6(r) + select(0, 1, span < 60.0);
		var lo = 0.5; var hi = 1.1;
		if (roll <= 3 || c.diameter > B.diameter * 0.5) { lo = 0.0; hi = 0.16; } else if (roll <= 5) { lo = 0.16; hi = 0.5; }
		let part = uni(r, lo, hi);
		c.range = select(select(select(3, 2, part <= 1.0), 1, part <= 0.5), 0, part <= 0.16);
		c.rolled = 2.0 + span * part;
		c.nearest = max(roche * 1.2, 2.0 + gap);
		C[i] = c;
	}
	for (var i = 1; i < count; i++) {
		let held = C[i];
		var at = i;
		while (at > 0 && (C[at - 1].range > held.range || (C[at - 1].range == held.range && C[at - 1].nearest > held.nearest))) { C[at] = C[at - 1]; at--; }
		C[at] = held;
	}
	var taken = 2.0;
	for (var i = 0; i < count; i++) {
		let c = C[i];
		let radius = c.diameter / B.diameter / 2.0;
		var reserved = 0.0;
		for (var j = i + 1; j < count; j++) { if (C[j].range == c.range) { reserved += C[j].diameter / B.diameter + gap; } }
		let from_ = select(select(select(1.0, 0.5, c.range == 2), 0.16, c.range == 1), 0.0, c.range == 0);
		let to_ = select(select(select(1.1, 1.0, c.range == 2), 0.5, c.range == 1), 0.16, c.range == 0);
		let lo = max(c.nearest, max(2.0 + span * from_, taken + radius + gap));
		let hi = min(stable, 2.0 + span * to_) - reserved - radius;
		C[i].at = -1.0;
		if (hi < lo - 0.001) { continue; }
		C[i].at = min(max(c.rolled, lo), hi);
		taken = C[i].at + radius;
	}
	let zone = zoneOf(sun.lum, axis);
	for (var i = 0; i < count; i++) {
		let c = C[i];
		if (c.at < 0.0) { continue; }
		var w: World;
		w.size = c.size; w.diameter = c.diameter; w.mass = c.mass;
		w.kind = kindOf(c.size);
		w.dist = c.at * B.diameter;
		let twin = c.diameter > B.diameter * 0.5;
		let au = w.dist / KM_AU;
		w.days = sqrt(au * au * au / (select(B.mass, B.mass + c.mass, twin) / SUN_E)) * 365.25;
		let close = c.range == 0 || c.at <= 8.0;
		var t = -1; var mix = -1;
		if (c.diameter < 400.0) { t = 17; }
		else if (!scorched && w.kind == 1) {
			if (close && c.size >= 2) { t = select(4, 5, c.size >= 4); }
			else if (giant) { mix = 18 + zone; }
			else if (B.kind == 3) { mix = 15 + zone; }
		} else if (!scorched && w.kind == 2) {
			if (close && zone == 0) { t = 7; } else if (close || zone == 2) { mix = 21; }
		}
		if (t < 0) { if (mix < 0 && scorched) { t = rollType(r, zone, w.kind, true); } else { t = pick(r, select(mix, w.kind * 3 + zone, mix < 0)); } }
		w.material = settleMaterial(c.material, c.mass, c.diameter);
		let dense_ = density(c.mass, c.diameter);
		let heat = coreHeat(c.size, dense_, 0, true);
		var tidal = 0.0;
		var spin: Spin;
		var shredded = false;
		for (var turn = 0; turn < 2; turn++) {
			form(cl, &w, t, axis, false);
			if (turn == 1) { break; }
			let modifier = c.range * 2 - select(0, 6, c.size > 4);
			var ecc = eccentric(r, modifier);
			let day = rollDay(cl, 3, 0);
			let tilt = rollTilt(cl);
			let pull = 6 - select(0, i32(floor(c.at / 20.0)), c.at > 20.0) - select(0, 2, tilt > 90.0) + select(select(select(8, 6, B.mass < 1000.0), 4, B.mass < 100.0), 2, B.mass <= 10.0);
			spin = settleSpin(cl, gripOf(c.size, ecc, tilt, w.pressure) + pull, w.days * 24.0, 3, day, tilt, twin);
			if (spin.lock == 3 && ecc > 0.1) { ecc = min(ecc, eccentric(r, modifier)); }
			if (twin) { ecc = min(ecc, 0.005); }
			ecc = min(ecc, min(1.0 - 2.0 / c.at, stable / c.at - 1.0));
			let reach = w.dist / 1e6;
			let earths = c.diameter / 12742.0;
			let pulling = 10.83 * B.mass * B.mass * earths * earths / (reach * reach * reach * reach * reach * w.days * dense_);
			for (var tries = 0; tries < 8 && pulling * ecc * ecc > 5000.0; tries++) { ecc = uni(r, 0.0, ecc / 2.0); }
			tidal = pulling * ecc * ecc;
			w.ecc = ecc;
			if (tidal > 5000.0) { shredded = true; break; }
			let later = mature(r, t, w.kind, zone, tidal, heat);
			if (later == t) { break; }
			t = later;
		}
		if (shredded) { continue; }
		w.typ = t;
		skipInclination(r);
		w.tilt = spin.tilt; w.day = spin.day; w.lock = spin.lock; w.heat = heat + tidal;
		M[moonCount] = w;
		moonCount++;
	}
}

const AIR_POINTS = array<i32, 7>(-8, -8, 0, -8, -10, -12, -12);
const CLEAN_POINTS = array<i32, 9>(0, -3, -1, 0, -1, -3, -12, 0, 0);
const HAZARD_POINTS = array<i32, 8>(-3, -1, -3, -3, -2, -1, -2, -4);
const LIQUID_POINTS = array<i32, 14>(-4, -2, -2, -2, 0, 0, 0, 0, 0, -1, -2, -2, 0, 0);
fn scoreOf(w: World) -> i32 {
	var s = 10 + select(select(0, 1, w.size >= 9), -1, w.size <= 4);
	s += select(AIR_POINTS[w.air], CLEAN_POINTS[w.thick], w.thick == 6 || w.air == 2);
	if (w.air == 2) { for (var i = 0u; i < 8u; i++) { if (((w.haz >> i) & 1u) == 1u) { s += HAZARD_POINTS[i]; } } }
	s += LIQUID_POINTS[w.liquid];
	s += select(0, -4, w.kelvin < 253.0 || w.kelvin > 323.0) + select(0, -2, w.coldest < 253.0) + select(0, -2, w.hottest > 323.0);
	let g = gravityOf(w.mass, w.diameter);
	s += select(select(select(select(select(select(select(-6, -3, g <= 2.0), -1, g <= 1.4), 0, g <= 1.1), 1, g <= 0.9), -1, g <= 0.7), -2, g <= 0.4), -4, g <= 0.2);
	s += select(0, -2, w.lock == 2);
	s -= min(5, i32(floor(min(1e6, (w.heat + w.surge) / 100.0)))) + min(2, i32(floor(min(1e6, w.surge / 5.0))));
	return s;
}
fn emit(a: u32, b: u32, c: f32) {
	if (rowCount < job.stride) {
		let at = home + rowCount * 3u;
		scratch[at] = a; scratch[at + 1u] = b; scratch[at + 2u] = bitcast<u32>(c);
	}
	rowCount++;
}
fn emitWorld(w: World, moon: bool) {
	emit(u32(w.kind) | (u32(w.typ) << 3u) | (u32(w.size) << 8u) | (u32(w.material) << 13u) | (u32(w.air) << 16u) | (u32(w.thick) << 19u) | (u32(w.lock) << 23u) | (u32(w.life) << 26u) | select(0u, 1u << 30u, moon),
		u32(w.liquid) | (u32(w.chem) << 4u) | (w.haz << 7u) | (u32(w.eco) << 15u) | (u32(w.odd) << 18u) | (u32(scoreOf(w) + 64) << 21u), w.kelvin);
}

fn surround(cl: ptr<function, u32>, axis: f32, years: f32, scorched: bool, trojan: bool) {
	var moonSizes = 0; var facing = 0; var twin = -1;
	for (var m = 0; m < moonCount; m++) {
		moonSizes += M[m].size;
		if (M[m].lock == 3) { facing++; }
		if (twin < 0 && M[m].diameter > B.diameter * 0.5) { twin = m; }
	}
	let zone = zoneOf(sun.lum, axis);
	let jovian = B.kind == 4;
	let heat = coreHeat(B.size, density(B.mass, B.diameter), moonSizes, false);
	var t = mature(cl, B.typ, B.kind, zone, 0.0, heat);
	B.material = settleMaterial(B.material, B.mass, B.diameter);
	var w = B;
	var spin: Spin;
	var own = 1u;
	var settled: World;
	var orbit = Orbit(axis, 0.0, years, scorched);
	var turn = 0;
	loop {
		var rng = select(*cl, own, turn == 2);
		form(&rng, &w, t, axis, turn == 2);
		if (turn == 0) {
			turn = 1;
			let day = rollDay(&rng, select(4, 2, jovian), i32(floor(sun.age / 2.0)));
			let tilt = rollTilt(&rng);
			let number = numberOf(axis);
			var pull = select(select(select(-i32(floor(number * 2.0)), 1, number < 3.0), 4, number < 2.0), 4 + i32(floor(10.0 * (1.0 - number))), number < 1.0);
			pull += select(select(select(2, 1, sun.mass < 5.0), -1, sun.mass < 1.0), -2, sun.mass < 0.5) - moonSizes - 4;
			var period = years * 365.25; var lock = 2;
			if (twin >= 0) { period = M[twin].days; lock = 4; }
			else if (!jovian && B.size > 0) {
				for (var m = 0; m < moonCount; m++) {
					if (M[m].lock != 3) { continue; }
					let d = M[m].dist / B.diameter;
					var near = select(select(select(select(0, -6, d > 60.0), 1, d < 40.0), 2, d < 20.0), 4, d < 10.0);
					if (d < 5.0) { near = 5 + i32(ceil((5.0 - d) * 5.0)); }
					let mine = M[m].size - 10 + near - 2 * (facing - 1);
					if (mine < pull) { continue; }
					pull = mine; period = M[m].days; lock = 4;
				}
			}
			spin = settleSpin(&rng, pull + gripOf(B.size, B.ecc, tilt, w.pressure), period * 24.0, lock, day, tilt, twin >= 0);
			var later = t;
			if (spin.lock == 2 && B.kind == 2 && t != 11) { later = select(19, 20, zone == 0); }
			if (later != t) { t = later; *cl = rng; continue; }
		}
		if (turn == 1) {
			if ((spin.lock == 2 || spin.lock == 4) && !trojan && B.ecc > 0.1) { B.ecc = min(B.ecc, eccentric(&rng, 0)); }
			orbit.ecc = B.ecc;
		}
		w.ecc = B.ecc; w.typ = t; w.tilt = spin.tilt; w.day = spin.day; w.lock = spin.lock; w.heat = select(heat, 0.0, jovian);
		if (turn == 1) {
			let starAt = axis * (1.0 - B.ecc) * KM_AU;
			let pulled = sun.mass * SUN_E;
			w.surge = 0.0;
			if (!jovian) {
				if (w.lock != 2) { w.surge = surgeOf(w.mass, w.diameter, pulled, starAt); }
				var faced = -1;
				if (w.lock == 4) {
					var best = BIG;
					for (var m = 0; m < moonCount; m++) { let g = abs(M[m].days - w.day / 24.0); if (g < best) { best = g; faced = m; } }
				}
				for (var m = 0; m < moonCount; m++) { if (m != faced) { w.surge += surgeOf(w.mass, w.diameter, M[m].mass, M[m].dist * (1.0 - M[m].ecc)); } }
			}
			for (var m = 0; m < moonCount; m++) {
				let c = M[m];
				var sum = surgeOf(c.mass, c.diameter, pulled, starAt);
				if (c.lock != 3) { sum += surgeOf(c.mass, c.diameter, w.mass, c.dist * (1.0 - c.ecc)); }
				for (var n = 0; n < moonCount; n++) { if (n != m) { sum += surgeOf(c.mass, c.diameter, M[n].mass, abs(M[n].dist - c.dist)); } }
				M[m].surge = sum;
			}
		}
		settled = settle(&rng, w, orbit);
		if (turn == 2) { break; }
		*cl = rng;
		if (settled.typ != 19) { break; }
		own = create(done(dig(H("chlorine:"), seedOf(B.mass, B.diameter))));
		if (rnd(&own) >= 0.1) { break; }
		turn = 2;
		t = 19;
	}
	marks[markCount] = Mark(rowCount, u32(moonCount), axis * (1.0 - B.ecc), axis * (1.0 + B.ecc));
	markCount++;
	emitWorld(settled, false);
	for (var m = 0; m < moonCount; m++) { emitWorld(settle(cl, M[m], orbit), true); }
}

const METAL_BASE = array<i32, 13>(60, 50, 40, 25, 15, 5, 0, 5, 5, 0, 0, 0, 0);
const METAL_DIE = array<f32, 13>(5, 5, 5, 5, 5, 5, 5, 2, 1, 1, 1, 0.5, 0);
const STONE_BASE = array<i32, 13>(0, 5, 15, 30, 35, 40, 40, 35, 30, 15, 5, 5, 0);
const STONE_DIE = array<f32, 13>(5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 2, 1);
const CARBON_BASE = array<i32, 13>(0, 0, 0, 0, 5, 5, 0, 10, 20, 40, 50, 60, 70);
const CARBON_DIE = array<f32, 13>(0, 0.5, 1, 1, 1, 2, 5, 5, 5, 5, 5, 5, 5);
fn addBelt(r: ptr<function, u32>, g: Region, slot: i32, axis: f32) {
	let number = numberOf(axis);
	let beyond = number - numberOf(sqrt(g.lum));
	let row = clamp(two(r) + select(select(0, 4, beyond > 2.00002), -4, beyond < -0.00002), 0, 12);
	var metal = METAL_BASE[row] + i32(ceil(f32(d6(r)) * METAL_DIE[row]));
	var stone = STONE_BASE[row] + i32(ceil(f32(d6(r)) * STONE_DIE[row]));
	var carbon = CARBON_BASE[row] + i32(ceil(f32(d6(r)) * CARBON_DIE[row]));
	let excess = max(0, metal + stone + carbon - 100);
	stone -= max(0, excess - metal);
	metal = max(0, metal - excess);
	let bulk = max(1, two(r) - i32(floor(sun.age / 2.0)) + carbon / 10);
	var modifier = select(0, 3, slot == slotCount - 1);
	if ((slot > 0 && L[max(slot - 1, 0)].kind == 2) || (slot < slotCount - 1 && L[min(slot + 1, 31)].kind == 2)) { modifier -= 1; }
	var spread = L[slot].spread;
	if (spread == 0.0) { spread = f32(two(r)) / 10.0; }
	let half_ = spread * f32(two(r) + modifier) / 20.0;
	beltFrom[beltCount] = max(g.inner, max(axis * 0.75, axisOf(number - half_)));
	beltTo[beltCount] = min(g.outer, min(axis * 1.25, axisOf(number + half_)));
	beltCount++;
	let richness = clamp(two(r) - 7 + bulk + metal / 10 - (carbon + 9) / 10, 2, 12);
	var ice = 0;
	let kelvin = kelvinAt(g.lum, axis);
	if (kelvin < 170.0) {
		let light = 100 - metal - stone;
		ice = i32(floor(f32(light) * (0.6 + 0.35 * min(1.0, (170.0 - kelvin) / 90.0)) + 0.5));
		carbon = min(carbon, light - ice);
	}
	emit((u32(metal) << 3u) | (u32(stone) << 10u) | (u32(carbon) << 17u) | (u32(ice) << 24u), u32(bulk) | (u32(richness) << 8u), kelvin);
}

fn fill(region: i32) {
	let g = G[region];
	let host = S[g.host];
	sun = Sun(g.lum, g.mass, host.age, host.sp, host.lc == 8 || host.lc == 9);
	markCount = 0; beltCount = 0;
	var r = regionStream(H("bodies:"));
	var scorchedLeft = 0;
	if (host.lc == 3 || host.sp == 10) { scorchedLeft = ri(&r, 1, 3); }
	var before = vec2f(0.0);
	var floor_ = 0.0;
	var first = true;
	for (var slot = 0; slot < slotCount; slot++) {
		let l = L[slot];
		if (l.kind == 1) { continue; }
		var axis = axisOf(l.number);
		let zone = zoneOf(g.lum, axis);
		var k = select(4, 0, l.kind == 3);
		if (l.kind == 0) { k = rockyKind(&r, zone); }
		var size = -1;
		if (k == 0) { _ = next(&r); } else { size = rollSize(&r, k); }
		var t = -1;
		if (first && zone == 0 && k == 1) {
			if (rnd(&r) <= 0.2) {
				let kelvin = 279.0 / uni(&r, 1000.0, 2000.0);
				let hot = sqrt(g.lum) * kelvin * kelvin;
				if (hot > g.inner) { axis = hot; t = 3; }
			}
		}
		first = false;
		let burned = scorchedLeft > 0;
		scorchedLeft--;
		let physical = slotStream(H("physical:"), slot);
		var planet: Planet;
		var open = true;
		for (var turn = 0; turn < 2; turn++) {
			var p = physical;
			planet = rollPlanet(&p, k, size, t, burned, axis);
			let half_ = 3.75 * cbrt((before.y + planet.mass) / (3.0 * g.mass * SUN_E));
			var clear = max(axis, floor_);
			if (half_ >= 1.0) { clear = BIG; } else { clear = max(clear, before.x * (1.0 + half_) / (1.0 - half_)); }
			for (var b = 0; b < bandCount; b++) { if (clear >= bandFrom[b] && clear <= bandTo[b]) { clear = bandTo[b] * 1.02; } }
			if (turn == 1) { if (clear > axis * 1.000001) { open = false; } }
			else { axis = clear; if (axis < g.inner * 0.99999 || axis > g.outer * 1.00001) { open = false; break; } }
		}
		if (!open) { continue; }
		floor_ = axis;
		if (k == 0) { addBelt(&r, g, slot, axis); continue; }
		before = vec2f(axis, planet.mass);
		B = World();
		B.kind = k; B.typ = planet.typ; B.size = size; B.diameter = planet.diameter; B.mass = planet.mass; B.material = planet.material;
		let years = sqrt(axis * axis * axis / g.mass);
		if (!paired) {
			let extra = select(select(0, 5, l.anomaly == 2), 2, l.anomaly == 1 || l.anomaly == 3 || l.anomaly == 4);
			B.ecc = min(eccentric(&r, extra), max(0.0, 1.0 - host.diameter * RAD / axis));
			if (l.anomaly >= 3) { _ = next(&r); _ = next(&r); } else { skipInclination(&r); }
		}
		var climates = slotStream(H("climate:"), slot);
		for (var turn = 0; turn <= l.trojans; turn++) {
			if (turn == 0) {
				var moons = slotStream(H("moons:"), slot);
				let n = numberOf(axis);
				var crowded = axis < 0.4 || (g.outer < 78700.0 && abs(n - numberOf(g.outer)) <= l.spread);
				for (var b = 0; b < bandCount; b++) { crowded = crowded || abs(n - numberOf(bandFrom[b])) <= l.spread || abs(n - numberOf(bandTo[b])) <= l.spread; }
				rollMoons(&moons, &climates, axis, burned, crowded);
			} else {
				let hostEcc = B.ecc;
				moonCount = 0;
				let tk = rockyKind(&r, zoneOf(g.lum, axis));
				let ts = rollSize(&r, tk);
				let p = rollPlanet(&r, tk, ts, -1, false, axis);
				_ = next(&r);
				B = World();
				B.ecc = hostEcc; B.kind = tk; B.size = ts; B.typ = p.typ; B.diameter = p.diameter; B.mass = p.mass; B.material = p.material;
			}
			surround(&climates, axis, years, burned && turn == 0, turn > 0);
		}
	}
	for (var i = 0; i < markCount; i++) {
		let m = marks[i];
		var hit = false;
		for (var b = 0; b < beltCount; b++) { hit = hit || (beltTo[b] >= m.near && beltFrom[b] <= m.far); }
		for (var j = 0u; j <= m.moons; j++) {
			if (m.row + j >= job.stride) { break; }
			let at = home + (m.row + j) * 3u + 1u;
			let word = scratch[at];
			let points = u32(max(0, i32((word >> 21u) & 127u) - 64 - select(0, 2, hit)));
			scratch[at] = (word & 0x1fffffu) | (points << 21u);
		}
	}
}
fn spreadOver(total: i32, region: i32, left: ptr<function, i32>, part: f32) -> i32 {
	let amount = select(f32(total) * part, f32(*left), region == regionCount - 1);
	let given = i32(select(floor(amount), ceil(amount), region == 0));
	*left -= given;
	return given;
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3u) {
	if (id.x >= job.count) { return; }
	let system = job.first + id.x;
	home = id.x * job.stride * 3u;
	rowCount = 0u;
	let seed = done(dig(job.galaxy, system));
	seedDigits(seed);
	var adrift = systemStream(H("adrift:"));
	if (rnd(&adrift) < 0.01) { head[system] = vec2u(0u, 0xffffffffu); return; }
	rollStars(seed);
	for (var s = 0; s < starCount; s++) { if (S[s].age < 0.1) { head[system] = vec2u(0u, 0xffffffffu); return; } }
	rollRegions();
	if (regionCount > 0) {
		var all = 0.0;
		for (var i = 0; i < regionCount; i++) { all += numberOf(G[i].outer) - numberOf(G[i].inner); }
		let counts = rollCounts();
		var left = counts;
		var strange: array<vec2i, 3>;
		var a = systemStream(H("anomalous-orbits:"));
		let odd = two(&a) - 9;
		for (var i = 0; i < odd; i++) {
			let roll = two(&a);
			let what = select(select(select(select(select(5, 4, roll <= 11), 3, roll == 9), 2, roll == 8), 1, roll <= 7), 0, false);
			if (paired && what != 1 && what != 5) { continue; }
			strange[i] = vec2i(what, ri(&a, 0, regionCount - 1));
		}
		for (var i = 0; i < regionCount; i++) {
			around = G[i].center;
			let part = (numberOf(G[i].outer) - numberOf(G[i].inner)) / all;
			var x = left.x; var y = left.y; var z = left.z;
			let giants = spreadOver(counts.x, i, &x, part);
			let belts = spreadOver(counts.y, i, &y, part);
			let rocky = spreadOver(counts.z, i, &z, part);
			left = vec3i(x, y, z);
			let mine = vec3i(select(0, strange[0].x, strange[0].y == i), select(0, strange[1].x, strange[1].y == i), select(0, strange[2].x, strange[2].y == i));
			rollSlots(i, giants, belts, rocky, mine);
			fill(i);
		}
	}
	let count = min(rowCount, job.stride);
	let start = atomicAdd(&used[0], count);
	head[system] = vec2u(start, count);
	for (var i = 0u; i < count * 3u; i++) { rows[start * 3u + i] = scratch[home + i]; }
}
