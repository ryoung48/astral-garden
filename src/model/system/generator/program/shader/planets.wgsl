struct Sun { lum: f32, mass: f32, age: f32, sp: i32, irradiated: bool, protostar: bool, primordial: bool }
var<private> sun: Sun;
fn isYoung() -> bool { return sun.protostar || sun.primordial; }
fn sizeByAge() -> i32 { return i32(floor(sun.age * 1000.0 + 0.001)); }
fn isForming() -> bool { return sun.protostar && sizeByAge() < 2; }
fn stretch() -> i32 { return select(select(0, 1, sun.primordial), 2, sun.protostar); }
fn largestYet() -> i32 { return select(99, sizeByAge(), isYoung()); }
fn shineOf(star: Star, lum: f32, mass: f32) -> Sun {
	let protostar = star.age < 0.01 && star.mass < 8.0;
	return Sun(lum, mass, star.age, star.sp, star.lc == 8 || star.lc == 9, protostar, star.age < 0.1 && !protostar);
}
fn adriftSun(age: f32) -> Sun { return Sun(0.0, 0.0, age, 9, false, false, false); }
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
fn seedOf(mass: f32, diameter: f32) -> u32 { return bitcast<u32>(diameter) ^ reverseBits(bitcast<u32>(mass)); }
const DENSE_BASE = array<f32, 6>(0.03, 0.18, 0.5, 0.82, 1.15, 1.5);
const DENSE_STEP = array<f32, 6>(0.03, 0.029, 0.03, 0.03, 0.03, 0.05);
struct Ground { material: i32, density: f32 }
fn rollGround(r: ptr<function, u32>, size: i32, axis: f32) -> Ground {
	if (size >= 16) { return Ground(6, uni(r, 0.08, 0.35)); }
	var beyond: f32;
	if (sun.lum == 0.0) { beyond = f32(d6(r) - 2); } else { beyond = numberOf(axis) - numberOf(sqrt(sun.lum)); }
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
