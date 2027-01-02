var<private> G: array<Region, 4>;
var<private> regionCount: i32;
var<private> paired: bool;
var<private> around: i32;

struct Slot { number: f32, spread: f32, kind: i32, anomaly: i32, trojans: i32 }
var<private> L: array<Slot, 32>;
var<private> slotCount: i32;
var<private> home: i32;
var<private> bandFrom: array<f32, 7>;
var<private> bandTo: array<f32, 7>;
var<private> bandCount: i32;
var<private> me: i32;
var<private> last: i32;
var<private> searching: bool;

fn aroundOf(h0: u32) -> u32 {
	var h = h0;
	if (paired) {
		if (around < 0) { h = ch(ch(ch(ch(ch(ch(ch(h, 98u), 105u), 110u), 97u), 114u), 121u), 58u); return ch(h, 48u); }
		h = ch(ch(ch(ch(ch(h, 115u), 116u), 97u), 114u), 58u);
	}
	return dig(h, u32(around));
}
fn regionStream(h: u32) -> u32 { return create(done(aroundOf(ch(sd(h), 58u)))); }
fn slotStream(h: u32, slot: i32) -> u32 { return regionStream(ch(dig(h, u32(slot)), 58u)); }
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
	let protostar = S[0].age < 0.01 && S[0].mass < 8.0;
	let primordial = S[0].age < 0.1 && !protostar;
	var giants = 0;
	if (two(&r) < select(10, 6, dead)) {
		var roll = two(&r) - remnants;
		if (starCount == 1 && S[0].lc == 5) { roll += 1; }
		if (dead || (sp >= 7 && sp <= 9)) { roll -= 2; }
		if (starCount >= 4) { roll -= 1; }
		giants = GIANTS[clamp(roll, 0, 13)];
	}
	var belts = 0;
	if (two(&r) >= select(8, 6, dead) - select(0, 4, primordial)) {
		var roll = two(&r) + remnants;
		if (giants > 0) { roll += 1; }
		if (protostar) { roll += 3; }
		if (primordial) { roll += 2; }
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
fn rollSlots(region: i32, giants: i32, belts: i32, rocky: i32, anomalies: vec3i, capital: bool) {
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
		var index = two(&b) + modifier;
		if (capital) { index = clamp(index, 1, total); }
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
	home = select(NONE, skip, capital);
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
			if (s != home && L[s].kind == 0 && (k != 1 || (s != skip && L[s].trojans == 0))) { open |= 1u << u32(s); left++; }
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
	var mark = home;
	for (var s = 1; s < slotCount; s++) {
		let held = L[s];
		var at = s;
		while (at > 0 && L[at - 1].number > held.number) { L[at] = L[at - 1]; if (mark == at - 1) { mark = at; } at--; }
		L[at] = held;
		if (home == s) { mark = at; }
	}
	home = mark;
}

const METAL_BASE = array<i32, 13>(60, 50, 40, 25, 15, 5, 0, 5, 5, 0, 0, 0, 0);
const METAL_DIE = array<f32, 13>(5, 5, 5, 5, 5, 5, 5, 2, 1, 1, 1, 0.5, 0);
const STONE_BASE = array<i32, 13>(0, 5, 15, 30, 35, 40, 40, 35, 30, 15, 5, 5, 0);
const STONE_DIE = array<f32, 13>(5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 2, 1);
const CARBON_BASE = array<i32, 13>(0, 0, 0, 0, 5, 5, 0, 10, 20, 40, 50, 60, 70);
const CARBON_DIE = array<f32, 13>(0, 0.5, 1, 1, 1, 2, 5, 5, 5, 5, 5, 5, 5);
fn addBelt(r: ptr<function, u32>, g: Region, slot: i32, axis: f32) -> i32 {
	let scale = select(1.0, 2.0, sun.primordial || isForming());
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
	let half_ = spread * f32(two(r) + modifier) * scale / 20.0;
	let inner = max(g.inner, max(axis * (1.0 - 0.25 * scale), axisOf(number - half_)));
	let outer = min(g.outer, min(axis * (1.0 + 0.25 * scale), axisOf(number + half_)));
	let richness = clamp(two(r) - 7 + bulk + metal / 10 - (carbon + 9) / 10, 2, 12);
	var ice = 0;
	let kelvin = kelvinAt(g.lum, axis);
	if (kelvin < 170.0) {
		let light = 100 - metal - stone;
		ice = i32(floor(f32(light) * (0.6 + 0.35 * min(1.0, (170.0 - kelvin) / 90.0)) + 0.5));
		carbon = min(carbon, light - ice);
	}
	let at = atomicAdd(&counters.belts, 1u);
	if (at < job.belts) { belts[at] = Belt(inner, outer, metal, stone, carbon, ice, bulk, richness); }
	return i32(at);
}
fn addBody(body: Body) -> i32 {
	let at = atomicAdd(&counters.bodies, 1u);
	if (at >= job.bodies) { return i32(at); }
	bodies[at] = body;
	bodies[at].system = me;
	bodies[at].next = NONE;
	if (last == NONE) { systems[me].first = i32(at); } else { bodies[min(u32(last), job.bodies - 1u)].next = i32(at); }
	last = i32(at);
	return i32(at);
}
fn addHost(body: Body) -> i32 {
	let at = addBody(body);
	if (u32(at) >= job.bodies) { return at; }
	bodies[at].leader = at;
	if (body.world.kind == 0 || (searching && (body.flags & HOME) == 0u)) { return at; }
	let host = atomicAdd(&counters.hosts, 1u);
	counters.list[host] = u32(at);
	atomicMax(&counters.groups, host / 64u + 1u);
	return at;
}
fn bodyAt(region: i32, k: i32, size: i32, planet: Planet, axis: f32) -> Body {
	var b = Body();
	b.world.kind = k; b.world.typ = planet.typ; b.world.size = size; b.world.material = planet.material;
	b.world.diameter = planet.diameter; b.world.mass = planet.mass; b.world.far = axis;
	b.world.period = sqrt(axis * axis * axis / G[region].mass);
	b.world.incl = G[region].incl;
	b.region = region; b.sharedWith = NONE; b.belt = NONE; b.leader = NONE; b.age = sun.age; b.envelope = -1.0;
	return b;
}
fn steer(r: ptr<function, u32>, b: ptr<function, Body>, host: Star, anomaly: i32, extra: i32) {
	let bend = select(select(0, 5, anomaly == 2), 2, anomaly == 1 || anomaly == 3 || anomaly == 4);
	(*b).world.ecc = min(eccentric(r, bend + extra), max(0.0, 1.0 - host.diameter * SUN_RADIUS_AU / (*b).world.far));
	if (anomaly >= 3) {
		let tens = f32(d6(r) + 2) * 10.0;
		(*b).world.incl = tens + f32(ri(r, 0, 9)) + select(0.0, 90.0, anomaly == 4);
	} else { (*b).world.incl = inclination(r); }
}
struct Growth { kind: i32, size: i32, chunks: i32 }
fn grow(k: i32, size: i32) -> Growth {
	if (k == 0) { return Growth(0, NONE, 0); }
	if (isForming()) {
		if (k != 4 || size == 16) { return Growth(0, NONE, 0); }
		return Growth(4, select(16, 18, size == 18), 0);
	}
	let cap = largestYet();
	if (k == 4 || size <= cap) { return Growth(k, size, 0); }
	return Growth(kindOf(cap), cap, size - cap);
}
fn fill(region: i32) {
	let g = G[region];
	let host = S[g.host];
	sun = shineOf(host, g.lum, g.mass);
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
		let isHome = slot == home;
		var k = select(4, 0, l.kind == 3);
		if (isHome) { k = 2; } else if (l.kind == 0) { k = rockyKind(&r, zone); }
		var size = NONE;
		if (k == 0) { _ = next(&r); } else if (isHome) { size = ri(&r, 7, 9); } else { size = rollSize(&r, k); }
		let grown = grow(k, size);
		k = grown.kind; size = grown.size;
		var t = select(NONE, 9, isHome);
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
			let half_ = 3.75 * cbrt((before.y + planet.mass) / (3.0 * g.mass * EARTHS_PER_SUN));
			var clear = max(axis, floor_);
			if (half_ >= 1.0) { clear = BIG; } else { clear = max(clear, before.x * (1.0 + half_) / (1.0 - half_)); }
			for (var b = 0; b < bandCount; b++) { if (clear >= bandFrom[b] && clear <= bandTo[b]) { clear = bandTo[b] * 1.02; } }
			if (turn == 1) { if (clear > axis * 1.000001) { open = false; } }
			else { axis = clear; if (axis < g.inner * 0.99999 || axis > g.outer * 1.00001) { open = false; break; } }
		}
		if (!open) { continue; }
		floor_ = axis;
		var body = bodyAt(region, k, size, planet, axis);
		if (k == 0) {
			body.belt = addBelt(&r, g, slot, axis);
			_ = addHost(body);
			continue;
		}
		before = vec2f(axis, planet.mass);
		if (!paired) { steer(&r, &body, host, l.anomaly, stretch()); }
		let n = numberOf(axis);
		var crowded = axis < 0.4 || (g.outer < 78700.0 && abs(n - numberOf(g.outer)) <= l.spread);
		for (var b = 0; b < bandCount; b++) { crowded = crowded || abs(n - numberOf(bandFrom[b])) <= l.spread || abs(n - numberOf(bandTo[b])) <= l.spread; }
		body.moonRng = slotStream(H("moons:"), slot);
		body.climateRng = slotStream(H("climate:"), slot);
		body.flags = select(0u, SCORCHED, burned) | select(0u, CROWDED, crowded) | select(0u, HOME, isHome);
		let leader = addHost(body);
		for (var trojan = 0; trojan < l.trojans; trojan++) {
			let rolled = rockyKind(&r, zoneOf(g.lum, axis));
			let shrunk = grow(rolled, rollSize(&r, rolled));
			if (shrunk.kind == 0) { continue; }
			var other = bodyAt(region, shrunk.kind, shrunk.size, rollPlanet(&r, shrunk.kind, shrunk.size, NONE, false, axis), axis);
			other.leader = leader; other.sharedWith = leader;
			other.world.incl = body.world.incl;
			other.trojan = select(60, -60, d6(&r) <= 3);
			_ = addBody(other);
		}
		if (!isYoung()) { continue; }
		var y = slotStream(H("youth:"), slot);
		if (sun.protostar) {
			var dust = bodyAt(region, 0, NONE, Planet(0, 0.0, 0.0, 2), axis);
			dust.belt = addBelt(&y, g, slot, axis);
			dust.leader = leader;
			_ = addBody(dust);
		}
		for (var chunk = 0; chunk <= grown.chunks; chunk++) {
			var chunkSize = largestYet();
			let extra = chunk == grown.chunks;
			if (!extra) { chunkSize -= d6(&y) - select(0, 1, sun.protostar); }
			else if (!sun.primordial) { break; }
			else if (d6(&y) != 6) { break; }
			else { chunkSize = min(chunkSize, d6(&y)); }
			if (chunkSize < 0) { continue; }
			let number = n + f32(two(&y) - 7) / 10.0 * l.spread;
			let near = max(g.inner, min(g.outer, axisOf(number)));
			let chunkKind = kindOf(chunkSize);
			var piece = bodyAt(region, chunkKind, chunkSize, rollPlanet(&y, chunkKind, chunkSize, NONE, false, near), near);
			piece.leader = leader; piece.sharedWith = leader;
			if (!paired) { steer(&y, &piece, host, 0, stretch() + select(2, 3, extra)); }
			_ = addBody(piece);
		}
	}
}
fn spreadOver(total: i32, region: i32, left: ptr<function, i32>, part: f32) -> i32 {
	let amount = select(f32(total) * part, f32(*left), region == regionCount - 1);
	let given = i32(select(floor(amount), ceil(amount), region == 0));
	*left -= given;
	return given;
}

fn rollRogue() {
	var r = systemStream(H("rogue-planet:"));
	var at = 3;
	var roll = rnd(&r) * 10.0;
	roll -= 3.0; if (roll <= 0.0) { at = 0; } else { roll -= 2.0; if (roll <= 0.0) { at = 1; } else { roll -= 1.0; if (roll <= 0.0) { at = 2; } } }
	var k = 4; var size = 16 + at; var t = NONE;
	if (at == 3) { k = 2; size = 9 + d6(&r); t = rollType(&r, 2, k, false); }
	sun = adriftSun(uni(&r, 1.0, 13.0));
	G[0].mass = 1.0; G[0].incl = 0.0;
	var body = bodyAt(0, k, size, rollPlanet(&r, k, size, t, false, BIG), BIG);
	body.world.period = BIG;
	body.moonRng = systemStream(H("rogue-moons:"));
	body.climateRng = systemStream(H("rogue-climate:"));
	body.flags = CROWDED | ROGUE;
	var skies = systemStream(H("rogue-envelope:"));
	if (k != 4) { if (rnd(&skies) < 0.5) { body.envelope = exp(uni(&skies, log(10.0), log(3000.0))); } }
	_ = addHost(body);
}

@compute @workgroup_size(64)
fn placeBodies(@builtin(global_invocation_id) id: vec3u) {
	if (id.x >= job.count) { return; }
	me = i32(id.x);
	last = NONE;
	searching = job.searching == 1u;
	starCount = systems[me].starCount;
	regionCount = systems[me].regionCount;
	paired = systems[me].paired == 1u;
	let capital = systems[me].capital == 1u;
	S = systems[me].stars;
	G = systems[me].regions;
	useSeed(systems[me].seed, systems[me].attempt);
	if (starCount == 0) { rollRogue(); return; }
	if (regionCount == 0) { return; }
	var all = 0.0;
	for (var i = 0; i < regionCount; i++) { all += numberOf(G[i].outer) - numberOf(G[i].inner); }
	let counts = rollCounts();
	var left = counts;
	var strange: array<vec2i, 3>;
	var a = systemStream(H("anomalous-orbits:"));
	let odd = two(&a) - 9;
	for (var i = 0; i < odd; i++) {
		let roll = two(&a);
		let what = select(select(select(select(5, 4, roll <= 11), 3, roll == 9), 2, roll == 8), 1, roll <= 7);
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
		rollSlots(i, giants, belts, rocky, mine, capital);
		fill(i);
	}
}
