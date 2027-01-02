struct Candidate { size: i32, material: i32, range: i32, diameter: f32, mass: f32, rolled: f32, nearest: f32, at: f32 }
var<private> C: array<Candidate, 18>;
fn rollMoons(r: ptr<function, u32>, cl: ptr<function, u32>, axis: f32, scorched: bool, crowded: bool) {
	moonCount = 0;
	if (isForming()) { return; }
	let size = B.size;
	var dice = 0; var less = 0;
	if (size > 16) { dice = 4; less = 6; } else if (size > 15) { dice = 3; less = 7; } else if (size > 9) { dice = 2; less = 6; }
	else if (size > 2) { dice = 2; less = 8; } else if (size > 0) { dice = 1; less = 5; }
	var count = 0;
	for (var i = 0; i < dice; i++) { count += d6(r); }
	count = max(0, count - less - select(0, dice, crowded));
	var stable = BIG;
	if (sun.mass > 0.0) { stable = axis * (1.0 - B.ecc) * AU_KM * cbrt(B.mass / (3.0 * sun.mass * EARTHS_PER_SUN)) / 2.0 / B.diameter; }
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
		wished = min(wished, largestYet());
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
		w.far = c.at * B.diameter;
		let twin = c.diameter > B.diameter * 0.5;
		let au = w.far / AU_KM;
		w.period = sqrt(au * au * au / (select(B.mass, B.mass + c.mass, twin) / EARTHS_PER_SUN)) * 365.25;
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
			form(cl, &w, t, axis, false, false, -1.0);
			if (turn == 1) { break; }
			let modifier = c.range * 2 - select(0, 6, c.size > 4) + stretch();
			var ecc = eccentric(r, modifier);
			let day = rollDay(cl, 3, 0);
			let tilt = rollTilt(cl);
			let pull = 6 - select(0, i32(floor(c.at / 20.0)), c.at > 20.0) - select(0, 2, tilt > 90.0) + select(select(select(8, 6, B.mass < 1000.0), 4, B.mass < 100.0), 2, B.mass <= 10.0);
			spin = settleSpin(cl, gripOf(c.size, ecc, tilt, w.pressure) + pull, w.period * 24.0, 3, day, tilt, twin);
			if (spin.lock == 3 && ecc > 0.1) { ecc = min(ecc, eccentric(r, modifier)); }
			if (twin) { ecc = min(ecc, 0.005); }
			ecc = min(ecc, min(1.0 - 2.0 / c.at, stable / c.at - 1.0));
			let reach = w.far / 1e6;
			let earths = c.diameter / 12742.0;
			let pulling = 10.83 * B.mass * B.mass * earths * earths / (reach * reach * reach * reach * reach * w.period * dense_);
			for (var tries = 0; tries < 8 && pulling * ecc * ecc > 5000.0; tries++) { ecc = uni(r, 0.0, ecc / 2.0); }
			tidal = pulling * ecc * ecc;
			w.ecc = ecc;
			if (tidal > 5000.0) { shredded = true; break; }
			let later = mature(r, t, w.kind, zone, tidal, heat, c.size);
			if (later == t) { break; }
			t = later;
		}
		if (shredded) { continue; }
		w.typ = t;
		w.incl = inclination(r);
		w.tilt = spin.tilt; w.day = spin.day; w.lock = spin.lock; w.pull = spin.pull; w.heat = heat + tidal;
		M[moonCount] = w;
		moonCount++;
	}
}


@compute @workgroup_size(64)
fn addMoons(@builtin(global_invocation_id) id: vec3u) {
	if (id.x >= atomicLoad(&counters.hosts)) { return; }
	let at = counters.list[id.x];
	let body = bodies[at];
	useBody(body);
	var r = body.moonRng;
	var climates = body.climateRng;
	rollMoons(&r, &climates, B.far, (body.flags & SCORCHED) != 0u, (body.flags & CROWDED) != 0u);
	bodies[at].climateRng = climates;
	if (moonCount == 0) { return; }
	let first = atomicAdd(&counters.moons, u32(moonCount));
	bodies[at].firstMoon = i32(first);
	bodies[at].moonCount = moonCount;
	if (first + u32(moonCount) > job.moons) { return; }
	for (var m = 0u; m < u32(moonCount); m++) { moons[first + m] = M[m]; }
}
