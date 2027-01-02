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
fn isKneaded(moon: World) -> bool {
	let stress = moon.heat + moon.surge;
	return stress > ACTIVE_STRESS && stress - coreHeat(moon.size, density(moon.mass, moon.diameter), 0, true) > KNEADING_STRESS;
}
fn kneadedType(r: ptr<function, u32>, moon: World) -> i32 {
	if (moon.kind != 1) { return moon.typ; }
	if (moon.heat + moon.surge > MELTING_STRESS) { return 3; }
	if ((moon.typ != 1 && moon.typ != 18) || !isKneaded(moon)) { return moon.typ; }
	return select(4, 5, rnd(r) < 1.0 / 3.0);
}
fn surround(cl: ptr<function, u32>, scorched: bool, trojan: bool, home: bool, envelope: f32) {
	let axis = B.far;
	let years = B.period;
	var moonSizes = 0; var facing = 0; var twin = -1;
	for (var m = 0; m < moonCount; m++) {
		moonSizes += M[m].size;
		if (M[m].lock == 3) { facing++; }
		if (twin < 0 && M[m].diameter > B.diameter * 0.5) { twin = m; }
	}
	let zone = zoneOf(sun.lum, axis);
	let jovian = B.kind == 4;
	let heat = coreHeat(B.size, density(B.mass, B.diameter), moonSizes, false);
	var t = mature(cl, B.typ, B.kind, zone, 0.0, heat, B.size);
	B.material = settleMaterial(B.material, B.mass, B.diameter);
	var w = B;
	var spin: Spin;
	var own = 1u;
	var settled: World;
	var glow = 0.0;
	if (jovian && sun.lum == 0.0) { glow = 100.0 * pow(B.mass / 318.0, 0.4) * pow(sun.age / 4.5, -0.32); }
	var orbit = Orbit(axis, 0.0, years, scorched, 0.0);
	var turn = 0;
	loop {
		var rng = select(*cl, own, turn == 2);
		form(&rng, &w, t, axis, turn == 2, home, envelope);
		if (turn == 0) {
			turn = 1;
			let day = rollDay(&rng, select(4, 2, jovian), i32(floor(sun.age / 2.0)));
			let tilt = rollTilt(&rng);
			let number = numberOf(axis);
			var pull = select(select(select(-i32(floor(number * 2.0)), 1, number < 3.0), 4, number < 2.0), 4 + i32(floor(10.0 * (1.0 - number))), number < 1.0);
			pull += select(select(select(2, 1, sun.mass < 5.0), -1, sun.mass < 1.0), -2, sun.mass < 0.5) - moonSizes - 4;
			var period = years * 365.25; var lock = 2;
			if (twin >= 0) { period = M[twin].period; lock = 4; }
			else if (!jovian && B.size > 0) {
				for (var m = 0; m < moonCount; m++) {
					if (M[m].lock != 3) { continue; }
					let d = M[m].far / B.diameter;
					var near = select(select(select(select(0, -6, d > 60.0), 1, d < 40.0), 2, d < 20.0), 4, d < 10.0);
					if (d < 5.0) { near = 5 + i32(ceil((5.0 - d) * 5.0)); }
					let mine = M[m].size - 10 + near - 2 * (facing - 1);
					if (mine < pull) { continue; }
					pull = mine; period = M[m].period; lock = 4;
				}
			}
			spin = settleSpin(&rng, pull + gripOf(B.size, B.ecc, tilt, w.pressure), period * 24.0, lock, day, tilt, twin >= 0);
			var later = t;
			if (spin.lock == 2 && B.kind == 2 && t != 11 && t != 22) { later = select(19, 20, zone == 0); }
			if (later != t) { t = later; *cl = rng; continue; }
		}
		if (turn == 1) {
			if ((spin.lock == 2 || spin.lock == 4) && !trojan && B.ecc > 0.1) { B.ecc = min(B.ecc, eccentric(&rng, stretch())); }
			orbit.ecc = B.ecc;
		}
		w.ecc = B.ecc; w.typ = t; w.tilt = spin.tilt; w.day = spin.day; w.lock = spin.lock; w.pull = spin.pull; w.heat = select(heat, 0.0, jovian);
		if (turn == 1) {
			let starAt = axis * (1.0 - B.ecc) * AU_KM;
			let pulled = sun.mass * EARTHS_PER_SUN;
			w.surge = 0.0;
			if (!jovian) {
				if (w.lock != 2 && pulled > 0.0) { w.surge = surgeOf(w.mass, w.diameter, pulled, starAt); }
				var faced = -1;
				if (w.lock == 4) {
					var best = BIG;
					for (var m = 0; m < moonCount; m++) { let g = abs(M[m].period - w.day / 24.0); if (g < best) { best = g; faced = m; } }
				}
				for (var m = 0; m < moonCount; m++) { if (m != faced) { w.surge += surgeOf(w.mass, w.diameter, M[m].mass, M[m].far * (1.0 - M[m].ecc)); } }
			}
			for (var m = 0; m < moonCount; m++) {
				let c = M[m];
				var sum = 0.0;
				if (pulled > 0.0) { sum = surgeOf(c.mass, c.diameter, pulled, starAt); }
				if (c.lock != 3) { sum += surgeOf(c.mass, c.diameter, w.mass, c.far * (1.0 - c.ecc)); }
				for (var n = 0; n < moonCount; n++) { if (n != m) { sum += surgeOf(c.mass, c.diameter, M[n].mass, abs(M[n].far - c.far)); } }
				M[m].surge = sum;
			}
		}
		settled = settle(&rng, w, orbit, glow);
		if (turn == 2) { break; }
		*cl = rng;
		if (settled.typ != 19 || home) { break; }
		own = create(done(dig(H("chlorine:"), seedOf(B.mass, B.diameter))));
		if (rnd(&own) >= 0.1) { break; }
		turn = 2;
		t = 19;
	}
	B = settled;
	for (var m = 0; m < moonCount; m++) {
		var moon = M[m];
		let kneaded = kneadedType(cl, moon);
		if (kneaded != moon.typ) {
			moon.typ = kneaded;
			form(cl, &moon, kneaded, axis, false, false, -1.0);
		}
		M[m] = settle(cl, moon, orbit, 0.0);
		if (M[m].typ == 1 && isKneaded(moon)) { M[m].typ = 4; }
	}
}

fn isBombarded(body: Body) -> bool {
	let near = B.far * (1.0 - B.ecc); let far = B.far * (1.0 + B.ecc);
	var at = systems[body.system].first;
	for (var step = 0; step < 512 && at != NONE; step++) {
		let other = bodies[at].belt;
		if (other != NONE && bodies[at].region == body.region) { if (belts[other].outer >= near && belts[other].inner <= far) { return true; } }
		at = bodies[at].next;
	}
	return false;
}
fn thrives(body: Body) -> bool {
	return B.typ == 9 && B.air == 2 && B.haz == 0u && B.day <= 72.0 && B.kelvin >= 279.0 && B.kelvin <= 303.0 && scoreOf(B) - select(0, 2, isBombarded(body)) > 8;
}

@compute @workgroup_size(64)
fn settleWorlds(@builtin(global_invocation_id) id: vec3u) {
	if (id.x >= atomicLoad(&counters.hosts)) { return; }
	let leader = i32(counters.list[id.x]);
	var at = leader;
	var climates = bodies[leader].climateRng;
	var ecc = 0.0;
	for (var step = 0; step < 64 && at != NONE; step++) {
		let body = bodies[at];
		if (body.leader != leader) { break; }
		let here = at;
		at = body.next;
		if (body.belt != NONE) { continue; }
		useBody(body);
		if (body.trojan != 0) { B.ecc = ecc; }
		moonCount = body.moonCount;
		for (var m = 0; m < moonCount; m++) { M[m] = moons[body.firstMoon + m]; }
		let home = (body.flags & HOME) != 0u;
		surround(&climates, (body.flags & SCORCHED) != 0u, body.trojan != 0, home, body.envelope);
		if (here == leader) { ecc = B.ecc; }
		if (home) {
			B.life = 10; B.eco = 6;
			asked[body.system].x = u32(thrives(body));
		}
		bodies[here].world = B;
		for (var m = 0; m < moonCount; m++) { moons[body.firstMoon + m] = M[m]; }
	}
}
