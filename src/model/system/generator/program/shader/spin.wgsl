const MELTING_STRESS = 1000.0;
const KNEADING_STRESS = 5.0;
const ACTIVE_STRESS = 10.0;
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
struct Spin { day: f32, tilt: f32, lock: i32, pull: i32 }
fn settleSpin(r: ptr<function, u32>, modifier: i32, period: f32, lock: i32, day: f32, tilt: f32, mutual: bool) -> Spin {
	var roll = two(r) + modifier;
	if (!mutual && roll >= 12) { if (two(r) == 12) { roll = two(r); } }
	var upright = tilt;
	if (tilt > 3.0) { upright = f32(two(r)) / 10.0; }
	if (mutual) { return Spin(period, upright, lock, 12); }
	if (roll >= 12) { return Spin(period, upright, lock, modifier); }
	if (roll == 11) { return Spin(period * 2.0 / 3.0, upright, 1, modifier); }
	if (roll == 10) { return Spin(f32(d6(r)) * 240.0, select(tilt, 180.0 - tilt, tilt < 90.0), 0, modifier); }
	if (roll == 9) { return Spin(f32(d6(r)) * 120.0, tilt, 0, modifier); }
	return Spin(day * select(select(select(select(1.0, 1.5, roll == 5), 2.0, roll == 6), 3.0, roll == 7), 5.0, roll == 8), tilt, 0, modifier);
}
fn coreHeat(size: i32, dense: f32, moonSizes: i32, isMoon: bool) -> f32 {
	let stress = f32(size) - sun.age + select(0.0, 1.0, isMoon) + select(select(0.0, -1.0, dense < LIGHT_DENSITY), 2.0, dense > HEAVY_DENSITY) + f32(moonSizes);
	let f = floor(stress);
	return select(f * f, 0.0, stress < 1.0);
}
fn settledType(r: ptr<function, u32>, t: i32, k: i32, zone: i32, tidal: f32, heat: f32) -> i32 {
	let total = heat + tidal;
	if (k == 1 && total > MELTING_STRESS) { return 3; }
	let restless = t == 4 || t == 5;
	if ((t == 1 || t == 18) && tidal > KNEADING_STRESS) { return select(4, 5, rnd(r) < 1.0 / 3.0); }
	if (t == 1 && total > 20.0) { return 18; }
	if ((restless || t == 18) && total < 1.0) {
		if (zone == 2) { if (rnd(r) >= 0.5) { return 2; } }
		return 1;
	}
	return select(t, 18, restless && tidal < 1.0);
}
fn mature(r: ptr<function, u32>, t0: i32, k: i32, zone: i32, tidal: f32, heat: f32, size: i32) -> i32 {
	let t = settledType(r, t0, k, zone, tidal, heat);
	if (!isYoung() || t == 3 || k == 4 || size < 2) { return t; }
	let grown = f32(size - 2);
	return select(20 + k, t, sun.age * 1000.0 / (grown * grown + 2.0) >= 1.0);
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

var<private> B: World;
var<private> M: array<World, 18>;
var<private> moonCount: i32;

fn useBody(b: Body) {
	B = b.world;
	if ((b.flags & ROGUE) != 0u) { sun = adriftSun(b.age); return; }
	let region = systems[b.system].regions[b.region];
	sun = shineOf(systems[b.system].stars[region.host], region.lum, region.mass);
}
