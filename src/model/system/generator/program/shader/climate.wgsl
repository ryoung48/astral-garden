const WATER = 1; const AMMONIA = 2; const METHANE = 3; const SULFUR = 4; const CHLORINE = 5;
struct Makeup { code: i32, liquid: i32, chem: i32, crust: i32 }
fn cold(r: ptr<function, u32>, zone: i32, shift: i32, wettest: i32) -> i32 {
	let roll = d6(r) + select(0, 2, zone == 2) + shift;
	return select(select(3, 2, roll <= wettest + 2), 1, roll <= wettest);
}
fn rich(r: ptr<function, u32>) -> i32 { let roll = two(r); return select(select(5, 4, roll <= 11), 1, roll <= 8); }
fn foul(r: ptr<function, u32>) -> i32 { return select(11, 10, rnd(r) < 0.8); }
fn airCode(r: ptr<function, u32>, size: i32, chem: i32) -> i32 { if (chem == 1) { return clamp(two(r) - 7 + size, 2, 9); } return foul(r); }
fn rollMakeup(r: ptr<function, u32>, t: i32, size: i32, zone: i32, chlorinated: bool, home: bool) -> Makeup {
	if (home) { return Makeup(6, ri(r, 5, 9), 1, 0); }
	let shift = select(select(0, 4, sun.sp == 6), 2, sun.sp == 5);
	var m = Makeup(0, 0, 0, 0);
	switch (t) {
		case 11, 14: { m.code = 1; }
		case 16: { m.code = 1; m.crust = 2; }
		case 15: { m = Makeup(14, 13, 0, 2); }
		case 3, 21, 22, 23: { m.code = 1; m.liquid = 12; }
		case 10: { m.code = select(12, 11, ri(r, 1, 3) == 1); }
		case 20: { if (d6(r) > 3) { m.code = foul(r); } }
		case 12: { m.code = 13; if (d6(r) > 2) { m.liquid = two(r) - 2; } }
		case 4: { m.code = select(1, 10, d6(r) + size - 6 >= 2); m.liquid = clamp(two(r) + size - 11, 0, 11); }
		case 1: { m.liquid = clamp(two(r) + size - 11 + 2 * (zone - 1), 0, 10); }
		case 2: {
			m.chem = cold(r, zone, 0, 4); m.crust = 1;
			m.code = select(1, 0, d6(r) <= 4);
			if (d6(r) <= 2) { m.liquid = 10; } else { m.liquid = max(1, two(r) - 2); }
		}
		case 18: {
			m.chem = cold(r, zone, 0, 4); m.code = 1;
			if (d6(r) > 3) { m.code = foul(r); }
			m.liquid = clamp(two(r) + size - 7 - select(0, 4, m.code == 1), 0, 10);
		}
		case 5: {
			m.chem = cold(r, zone, select(0, -2, zone == 0), 4);
			m.code = airCode(r, size, m.chem);
			let a = d3(r); m.liquid = a + d3(r) - 2;
			m.crust = select(0, 1, m.chem == 3);
		}
		case 7: { m.chem = cold(r, zone, shift, 6); m.code = airCode(r, size, m.chem); m.liquid = ri(r, 1, 3); }
		case 19: { m.chem = select(1, 5, chlorinated); m.code = airCode(r, size, m.chem); m.liquid = max(1, two(r) - 2); }
		case 8: {
			m.chem = cold(r, zone, shift, 6);
			let die = d6(r);
			if (m.chem == 1) { m.code = clamp(two(r) + size - 6 - shift / 2, 2, 12); } else { m.code = select(select(12, 10, die <= 4), 1, die == 1); }
			m.liquid = select(11, 10, rnd(r) < 5.0 / 6.0);
		}
		case 13: {
			m.chem = 3;
			if (d6(r) + shift <= 6) { m.chem = rich(r); }
			m.code = min(d6(r) + 8, 13); m.liquid = 11;
		}
		case 9: {
			m.chem = cold(r, zone, shift, 6);
			if (m.chem == 1) { m.chem = rich(r); }
			m.code = airCode(r, size, m.chem); m.liquid = ri(r, 4, 9);
		}
		default: {}
	}
	return m;
}

struct Air { air: i32, thick: i32, odd: i32, haz: u32, pressure: f32 }
const AIR_THICK = array<i32, 8>(1, 1, 2, 2, 3, 3, 4, 4);
const EXO_THICK = array<i32, 13>(1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5);
const MIN_BAR = array<f32, 9>(0.0, 0.1, 0.43, 0.7, 1.5, 2.5, 0.7, 100.0, 1000.0);
const MAX_BAR = array<f32, 9>(0.0009, 0.42, 0.69, 1.49, 2.49, 10.0, 1.49, 1000.0, 5000.0);
fn rollAir(r: ptr<function, u32>, code0: i32, t: i32, size: i32, gravity: f32, liquid: i32, warmth: f32) -> Air {
	var a = Air(0, 0, 0, 0u, 0.0);
	var tainted = false; var caustic = false; var strange = false;
	let hostile = warmth < 196.15 || warmth > 473.15;
	let hot = warmth >= 443.65; let chilly = warmth <= 204.65;
	let code = select(code0, min(code0, 1), size <= 1);
	if (code <= 1) { a.air = code; }
	else if (code < 10 && !hostile) { a.air = 2; a.thick = AIR_THICK[code - 2]; tainted = ((0xA5u >> u32(code - 2)) & 1u) == 1u; }
	else if (code <= 10) {
		var roll = two(r);
		if (size >= 2 && size <= 4) { roll -= 2; }
		if (hot) { roll -= 2; }
		if (chilly) { roll += 2; }
		if (t == 10) { roll += 4; }
		let row = clamp(roll, 2, 14) - 2;
		a.air = 3; a.thick = EXO_THICK[row]; tainted = ((0x16A5u >> u32(row)) & 1u) == 1u; caustic = roll == 12;
	} else if (code <= 12) {
		let insidious = code == 12;
		var roll = two(r) + select(0, 2, insidious);
		if (size <= 4) { roll -= 3; }
		if (size >= 8) { roll += 2; }
		if (hot) { roll += 4; }
		if (chilly) { roll -= 2; }
		if (t == 10) { roll += 4; }
		a.air = select(4, 5, insidious);
		a.thick = 1 + select(0, 1, roll > 3) + select(0, 1, roll > 5) + select(0, 1, roll > 7) + select(0, 1, roll > 10);
	} else if (code == 13) {
		let shallow = select(1.0, 0.0, t == 13);
		var roll = rnd(r) * (1.5 + shallow * 1.75);
		a.thick = 8;
		roll -= shallow;
		if (roll <= 0.0) { a.thick = 1; }
		else {
			roll -= 1.0; if (roll <= 0.0) { a.thick = 5; }
			else { roll -= 0.5; if (roll <= 0.0) { a.thick = 6; } else { roll -= shallow / 2.0; if (roll <= 0.0) { a.thick = 7; } } }
		}
		if (a.thick >= 7) { a.air = 6; }
		else {
			a.air = 3;
			if (!hostile && rnd(r) >= 1.0 / 6.0) { a.air = 2; }
			strange = a.thick == 6;
		}
	} else if (code == 15) { a.air = 3; a.thick = 6; strange = true; }
	else { a.air = 6; a.thick = 8; }
	if (strange) {
		let layered = gravity > 1.2; let wet = liquid >= 5; let steamy = wet && t != 13;
		let total = 4 + select(0, 1, layered) + select(0, 1, wet) + select(0, 1, steamy);
		var roll = rnd(r) * f32(total);
		a.odd = 7;
		for (var i = 1; i < 8; i++) {
			if ((i == 2 && !layered) || (i == 6 && !wet) || (i == 4 && !steamy)) { continue; }
			roll -= 1.0;
			if (roll <= 0.0) { a.odd = i; break; }
		}
	}
	if (caustic) { a.haz = 132u; }
	else if (tainted) {
		let breathable = a.air == 2;
		let lifeless = a.air == 6 || sun.age < 0.1;
		let mild = breathable && a.thick >= 2 && a.thick <= 4;
		let shift = select(select(0, 2, breathable && a.thick == 4), -2, breathable && a.thick == 2);
		for (var i = 0; i < 3; i++) {
			let roll = two(r) + shift;
			let oxygen = mild && i == 0;
			if (roll <= 2) { a.haz |= select(4u, 1u, oxygen); }
			else if (roll >= 12) { a.haz |= select(4u, 2u, oxygen); }
			else if (roll == 3 || roll == 11) { a.haz |= 8u; }
			else if (roll == 4 || roll == 9) { a.haz |= select(16u, 4u, lifeless); }
			else if (roll == 6 || roll == 10) { a.haz |= 32u; }
			else { a.haz |= select(4u, 64u, roll == 8); }
			if (roll != 10) { break; }
		}
	}
	if (sun.irradiated && a.air > 1) { a.haz |= 8u; }
	var lo = MIN_BAR[a.thick]; var hi = MAX_BAR[a.thick];
	if (a.air == 1) { lo = 0.001; hi = 0.09; }
	else if (a.odd == 4) { lo = 2.5; hi = 5.0; }
	else if (t == 13 && (a.thick == 3 || a.thick == 6)) { lo = 1.0; }
	a.pressure = uni(r, lo, hi);
	return a;
}

fn youthCode(r: ptr<function, u32>, size: i32) -> i32 {
	if (size < 2) { return 0; }
	let rolled = two(r) - 7 + size + select(2, 4, sun.protostar);
	if (rolled >= 16) { return 17; }
	if (rolled >= 13) { return 15; }
	if (rolled >= select(8, 6, sun.protostar)) { return 12; }
	return select(max(0, rolled), 10, rolled >= 2);
}

fn form(r: ptr<function, u32>, w: ptr<function, World>, t: i32, axis: f32, chlorinated: bool, home: bool, envelope: f32) {
	let warmth = kelvinAt(sun.lum, axis);
	let size = (*w).size;
	let m = rollMakeup(r, t, size, zoneOf(sun.lum, axis), chlorinated, home);
	var liquid = m.liquid;
	if (liquid < 10) { liquid = max(0, liquid - select(select(0, 2, warmth > 303.15), 6, warmth > 353.15)); }
	let gravity = gravityOf((*w).mass, (*w).diameter);
	var a: Air;
	var code = m.code;
	if (isYoung() && (*w).kind != 4) { code = youthCode(r, size); }
	for (var i = 0; i < 2; i++) {
		a = rollAir(r, code, t, size, gravity, liquid, warmth);
		if (envelope >= 0.0 || (*w).material != 7 || a.air != 2) { break; }
		code = 10;
	}
	if (envelope >= 0.0) { a = Air(6, 8, 0, 0u, envelope); }
	var water = select(0.0, 1.0, liquid == 11);
	if (liquid <= 10) { let part = f32(liquid) / 10.0; water = uni(r, max(0.0, part - 0.05), min(1.0, part + 0.05)); }
	let ground = f32(two(r)); let sky = f32(two(r));
	var albedo = (ground - 2.0) * 0.02 + 0.04;
	if (m.crust == 2) { albedo = 0.05 * ground + 0.05; } else if (m.crust == 1) { albedo = (ground - 3.0) * 0.05 + 0.2; }
	if (a.air <= 1 || a.thick == 1) { albedo += (sky - 3.0) * 0.01; }
	else if (a.thick == 5) { albedo += sky * 0.03; }
	else { albedo += select((sky - 2.0) * 0.05, sky * 0.01, a.air == 2); }
	if (liquid >= 6) { albedo += f32(two(r) - 4) * 0.03; } else if (liquid >= 2) { albedo += f32(two(r) - 2) * 0.02; }
	albedo = clamp(albedo, 0.02, 0.98);
	var green: f32;
	let blanket = sqrt(a.pressure) / 2.0;
	if ((*w).kind == 4) { green = uni(r, 1.5, 2.0); }
	else if (a.air < 1) { green = blanket; }
	else if (a.air == 3 || a.thick == 6) { green = blanket * max(f32(d6(r) - 1), 0.5); }
	else {
		var die = 6;
		if (a.air > 2) { die = d6(r); }
		if (die > 5) { die = two(r); die += d6(r); }
		green = select(blanket * f32(die), blanket + f32(die) * 0.01, a.air <= 2);
	}
	(*w).air = a.air; (*w).thick = a.thick; (*w).odd = a.odd; (*w).haz = a.haz; (*w).pressure = a.pressure;
	(*w).chem = m.chem; (*w).liquid = liquid; (*w).water = water; (*w).albedo = albedo; (*w).green = green;
}

struct Orbit { axis: f32, ecc: f32, years: f32, scorched: bool, inside: f32 }
fn fourth(x: f32) -> f32 { let s = x * x; return s * s; }
fn warm(w: World, o: Orbit, molten: bool) -> vec3f {
	let lean = sin(min(w.tilt, 180.0 - w.tilt) * 0.017453293);
	var seasons = lean;
	if (o.years < 0.1) { seasons = lean / 2.0; }
	else if (o.years > 2.0) { seasons = lean + min(0.25, o.years / 100.0); }
	seasons = min(1.0, seasons);
	let nights = select(sqrt(w.day) / 50.0, 1.0, w.lock == 2 || w.day >= 2500.0);
	let land = f32(10 - min(10, w.liquid)) / 20.0;
	let change = min(0.99, min(1.0, seasons + nights + land) / (1.0 + w.pressure));
	let kept = sun.lum * (1.0 - w.albedo) * (1.0 + w.green);
	var surface = vec3f(sqrt(sqrt(53.1441 + fourth(o.inside))));
	if (kept > 0.0) {
		let sunlit = 6059221281.0 * kept * vec3f(1.0, 1.0 + change, 1.0 - change);
		let axes = o.axis * vec3f(1.0, 1.0 - o.ecc, 1.0 + o.ecc);
		surface = sqrt(sqrt(sunlit / (axes * axes) + fourth(o.inside)));
	}
	return select(surface, max(surface, vec3f(1500.0)), molten);
}

fn vary(r: ptr<function, u32>, weight: f32) -> f32 { return weight * exp(uni(r, -0.7, 0.7)); }
fn unfrozen(bars: ptr<function, array<f32, GASES>>, kelvin: f32) -> f32 {
	var sum = 0.0;
	for (var g = 0; g < GASES; g++) { sum += min((*bars)[g], exp(STEEP[g] * (1.0 - BOILS[g] / kelvin))); }
	return sum;
}
fn freezeOut(w: ptr<function, World>, o: Orbit, warmth0: vec3f) -> vec3f {
	let air = (*w).air;
	let kelvin = warmth0.x;
	if (air == 0 || air == 6 || kelvin > 200.0) { return warmth0; }
	var rng = create(seedOf((*w).mass, (*w).diameter));
	let pressure = (*w).pressure; let green = (*w).green; let haz = (*w).haz;
	var v: array<f32, GASES>;
	let harsh = air == 4 || air == 5;
	let blanket = green / (sqrt(pressure) / 2.0);
	let washed = select(1.0, 1.0 - 0.8 * (*w).water, (*w).chem == 1 && (*w).liquid <= 11);
	let choked = (*w).typ == 10;
	let young = sun.age < 0.1;
	v[6] = vary(&rng, select(1.0, 0.04, choked));
	v[12] = vary(&rng, select(select(0.25 * blanket * blanket * washed, 4.0, air == 1), 1.0, choked));
	v[11] = vary(&rng, select(0.015, 0.001, choked));
	v[8] = vary(&rng, 0.002);
	v[5] = vary(&rng, 0.0005);
	v[0] = vary(&rng, select(0.05, 2.0, young));
	v[1] = vary(&rng, select(0.02, 0.3, young));
	v[7] = vary(&rng, select(0.002, 0.02, kelvin < 150.0));
	v[2] = vary(&rng, select(0.0005, 0.03, kelvin < 200.0));
	if (harsh) { v[3] = vary(&rng, 0.1); }
	v[14] = vary(&rng, select(0.001, 0.03, harsh));
	v[10] = vary(&rng, select(0.0001, 0.01, harsh));
	if ((*w).chem == 4) { v[14] += vary(&rng, 0.08); v[9] += vary(&rng, 0.05); }
	if ((*w).chem == 5) { v[15] += vary(&rng, 0.12); v[10] += vary(&rng, 0.04); }
	if ((*w).material == 7) { v[12] *= 0.3; v[2] += vary(&rng, 0.3); v[7] += vary(&rng, 0.1); }
	if ((*w).liquid == 12) { v[4] = vary(&rng, select(0.5, 0.02, air == 1)); v[14] += vary(&rng, 0.2); v[13] = vary(&rng, 0.3); }
	var oxygen = 0.0;
	if (air == 2) {
		var bar = 0.07;
		if ((haz & 1u) == 0u) { if ((haz & 2u) != 0u) { bar = 0.5; } else { bar = 0.1 + 0.2 * rnd(&rng); } }
		oxygen = min(0.35, bar / pressure);
	}
	if ((haz & 4u) != 0u) { v[7] += vary(&rng, 0.01); }
	if ((haz & 64u) != 0u) { v[14] += vary(&rng, 0.02); }
	if (air != 2) {
		let insidious = air == 5;
		v[16] = vary(&rng, select(select(0.0, 0.002, insidious), 0.01, (*w).material == 7));
		v[17] = vary(&rng, select(0.0, 0.004, insidious));
		v[18] = vary(&rng, 0.0);
		v[19] = v[2] * vary(&rng, 0.1) * select(0.0, 1.0, kelvin < 200.0);
		v[20] = vary(&rng, select(0.0, 0.8, (*w).liquid == 12));
	}
	let escape = 11.19 * sqrt((*w).mass / ((*w).diameter / 12742.0));
	let bare = kelvinAt(sun.lum, o.axis);
	var total = 0.0;
	for (var g = 0; g < GASES; g++) {
		let ratio = escape / (0.158 * sqrt(2.0 * bare / MOLAR[g]));
		v[g] *= 1.0 / (1.0 + exp((6.0 - ratio) * 3.0));
		total += v[g];
	}
	for (var g = 0; g < GASES; g++) { v[g] = v[g] / total * (1.0 - oxygen) * pressure; }
	v[8] += oxygen * pressure;
	var left = pressure;
	var warmth = warmth0;
	var later = unfrozen(&v, kelvin);
	if (later > pressure * 0.1) { return warmth0; }
	while (later < left * 0.99) {
		left = later;
		(*w).pressure = left;
		(*w).green = green * sqrt(left / pressure);
		warmth = warm(*w, o, false);
		later = unfrozen(&v, warmth.x);
	}
	(*w).odd = 0;
	if (left < 0.1) { (*w).air = select(1, 0, left < 0.001); (*w).thick = 0; (*w).haz = 0u; }
	else {
		if (air == 2) { (*w).air = 3; }
		(*w).haz = haz & ~3u;
		(*w).thick = 1 + select(0, 1, left >= 0.43) + select(0, 1, left >= 0.7) + select(0, 1, left >= 1.5) + select(0, 1, left >= 2.5);
	}
	return warmth;
}
fn boiling(chem: i32, pressure: f32) -> f32 {
	var freezing = 273.15; var boils = 373.15; var shift = 2.045e-4; var critical = 647.1;
	if (chem == 2) { freezing = 195.4; boils = 239.8; shift = 3.561e-4; critical = 405.4; }
	if (chem == 3) { freezing = 90.7; boils = 111.7; shift = 1.015e-3; critical = 190.6; }
	let inverse = 1.0 / boils - shift * log(pressure);
	return max(freezing, min(critical, select(BIG, 1.0 / inverse, inverse > 0.0)));
}
const BREATHED = array<i32, 9>(0, -3, -2, 0, 2, 2, -5, 0, 0);
const AIRED = array<i32, 7>(-6, -4, 0, -3, -5, -6, -5);
const WETTED = array<i32, 14>(-4, -2, -2, -2, 0, 0, 1, 1, 1, 2, 2, 2, 0, -4);
fn settle(r: ptr<function, u32>, world: World, orbit: Orbit, glow: f32) -> World {
	var w = world;
	var o = orbit;
	if (w.kind == 1 && w.heat + w.surge > MELTING_STRESS) { w.typ = 3; }
	var blanket = 1.0;
	if (sun.lum == 0.0 && w.kind != 4 && w.air == 6) { blanket = max(1.0, 1.47 * pow(w.pressure, 0.26) * pow(gravityOf(w.mass, w.diameter), -0.12)); }
	o.inside = (w.heat + min(1500.0, w.surge) + glow) * blanket;
	var warmth = freezeOut(&w, o, warm(w, o, w.liquid == 12));
	if (warmth.x > 1000.0 && w.liquid != 12 && w.kind != 4) { w.liquid = 12; w.water = 0.0; warmth = warm(w, o, true); if (blanket > 1.0 && w.kind == 2) { w.typ = 10; } }
	if (w.liquid <= 11) {
		let before = w.liquid;
		if (warmth.x > boiling(w.chem, w.pressure)) {
			var found = false;
			if (w.chem == 3 && warmth.x <= boiling(2, w.pressure)) { w.chem = 2; found = true; }
			else if ((w.chem == 3 || w.chem == 2) && warmth.x <= boiling(1, w.pressure)) { w.chem = 1; found = true; }
			if (!found) { w.liquid = 0; w.water = 0.0; }
		}
		if (w.liquid != before) {
			warmth = warm(w, o, false);
			if (w.typ == 8 || w.typ == 9) { w.typ = 7; } else if (w.typ == 2) { w.typ = 1; } else if (w.typ == 13) { w.typ = 12; }
		}
	}
	w.kelvin = warmth.x; w.hottest = warmth.y; w.coldest = warmth.z;
	let k = w.kelvin;
	let oxygen = w.air == 2 && w.thick != 6;
	w.luck = two(r) - 2;
	var life = w.luck;
	life += select(AIRED[w.air], BREATHED[w.thick], w.air == 2) - i32(w.haz & 1u) + WETTED[w.liquid];
	life += select(select(select(select(0, -2, sun.age < 4.0), -4, sun.age < 3.0), -8, sun.age < 2.0), -10, sun.age < 1.0);
	life += select(select(0, 2, k >= 279.0 && k <= 303.0), -4, k < 253.0 || k > 323.0);
	life += select(0, -2, w.coldest < 253.0) + select(0, -2, w.hottest > 323.0) + select(0, 2, k <= 223.0 && w.liquid > 1 && w.liquid < 10);
	life = max(0, life);
	if (life > 10) { life = ri(r, 0, 8); }
	if (sun.age < 0.1) { life = 0; }
	if (life == 0 && (w.haz & 19u) != 0u) { life = 1; }
	var stripped = false;
	if (oxygen && life == 0) { stripped = rnd(r) <= 0.8; }
	if (life >= 9 && !(oxygen && w.thick < 5)) { life = ri(r, 2, 8); }
	if (life >= 10) { if (rnd(r) > 0.8) { life = ri(r, 2, 8); } }
	if (stripped) { w.air = 3; }
	w.eco = 0;
	var remnant = o.scorched;
	if (!remnant) { remnant = rnd(r) < 0.05; }
	if (remnant && life > 0) { w.eco = 1; w.life = life; return w; }
	if (life < 7) { if (rnd(r) < 0.002) { w.life = ri(r, 2, 8); w.eco = 2; return w; } }
	if (life > 0) {
		if (!oxygen) { w.eco = 5; }
		else if (life < 6) { w.eco = 3 + wpick3(r, vec3f(2.0, 1.0, 2.0)); }
		else { w.eco = 3 + wpick3(r, vec3f(1.0, 2.0, 2.0)); }
	}
	w.life = life;
	return w;
}
