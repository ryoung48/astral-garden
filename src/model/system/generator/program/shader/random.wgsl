var<private> digits: array<u32, 24>;
var<private> digitCount: u32;

fn mul64(a: u32, b: u32) -> vec2u {
	let al = a & 0xffffu; let ah = a >> 16u; let bl = b & 0xffffu; let bh = b >> 16u;
	let p0 = al * bl; let p1 = al * bh; let p2 = ah * bl; let p3 = ah * bh;
	let mid = (p0 >> 16u) + (p1 & 0xffffu) + (p2 & 0xffffu);
	return vec2u((p0 & 0xffffu) | (mid << 16u), p3 + (p1 >> 16u) + (p2 >> 16u) + (mid >> 16u));
}
fn ch(h: u32, c: u32) -> u32 { return (h ^ c) * 16777619u; }
fn dig(h0: u32, n: u32) -> u32 {
	var h = h0; var p = 1u;
	while (n / p >= 10u) { p *= 10u; }
	while (p > 0u) { h = ch(h, 48u + (n / p) % 10u); p /= 10u; }
	return h;
}
fn write(n: u32) {
	var p = 1u;
	while (n / p >= 10u) { p *= 10u; }
	while (p > 0u) { digits[digitCount] = 48u + (n / p) % 10u; digitCount++; p /= 10u; }
}
fn useSeed(seed: u32, attempt: u32) {
	digitCount = 0u;
	write(seed);
	if (attempt == 0u) { return; }
	let home = array<u32, 6>(58u, 104u, 111u, 109u, 101u, 58u);
	for (var i = 0u; i < 6u; i++) { digits[digitCount] = home[i]; digitCount++; }
	write(attempt);
}
fn sd(h0: u32) -> u32 {
	var h = h0;
	for (var i = 0u; i < digitCount; i++) { h = ch(h, digits[i]); }
	return h;
}
fn done(h: u32) -> u32 {
	let a = select(h, ~h + 1u, h >= 0x80000000u);
	return select(a, 1u, a == 0u);
}
fn create(seed: u32) -> u32 {
	let m = mul64(seed, 9301u);
	let lo = m.x + 49297u;
	let hi = m.y + select(0u, 1u, lo < m.x);
	return ((lo % HALF_SEED) + hi * 4u) % HALF_SEED + 1u;
}
fn next(r: ptr<function, u32>) -> u32 {
	let m = mul64(*r, 16807u);
	var s = (m.x & PRIME) + ((m.y << 1u) | (m.x >> 31u));
	if (s >= PRIME) { s -= PRIME; }
	*r = s;
	return s - 1u;
}
fn rnd(r: ptr<function, u32>) -> f32 { return f32(next(r)) / 2147483646.0; }
fn uni(r: ptr<function, u32>, lo: f32, hi: f32) -> f32 { return rnd(r) * (hi - lo) + lo; }
fn below(r: ptr<function, u32>, n: u32) -> u32 {
	let m = mul64(next(r), n);
	let q = (m.y << 1u) | (m.x >> 31u);
	return q + select(0u, 1u, 2u * q + (m.x & PRIME) >= HALF_SEED);
}
fn ri(r: ptr<function, u32>, lo: i32, hi: i32) -> i32 { return lo + i32(below(r, u32(hi - lo + 1))); }
fn d6(r: ptr<function, u32>) -> i32 { return 1 + i32(below(r, 6u)); }
fn d3(r: ptr<function, u32>) -> i32 { return 1 + i32(below(r, 3u)); }
fn two(r: ptr<function, u32>) -> i32 { let a = d6(r); return a + d6(r); }
fn share(r: ptr<function, u32>) -> f32 { return uni(r, 0.1, 0.9); }
fn cbrt(x: f32) -> f32 { return select(pow(x, 1.0 / 3.0), 0.0, x <= 0.0); }
fn wpick3(r: ptr<function, u32>, w: vec3f) -> i32 {
	var roll = rnd(r) * (w.x + w.y + w.z);
	roll -= w.x; if (roll <= 0.0) { return 0; }
	roll -= w.y; if (roll <= 0.0) { return 1; }
	return 2;
}

const AXIS = array<f32, 21>(0.0, 0.4, 0.7, 1.0, 1.6, 2.8, 5.2, 10.0, 20.0, 40.0, 77.0, 154.0, 308.0, 615.0, 1230.0, 2500.0, 4900.0, 9800.0, 19500.0, 39500.0, 78700.0);
fn axisOf(n: f32) -> f32 {
	if (n <= 0.0) { return 0.0; }
	if (n >= 20.0) { return 78700.0; }
	let w = i32(floor(n));
	let a = AXIS[w];
	return a + (AXIS[w + 1] - a) * (n - f32(w));
}
fn numberOf(x: f32) -> f32 {
	if (x <= 0.0) { return 0.0; }
	if (x >= 78700.0) { return 20.0; }
	var w = 0;
	while (x > AXIS[w + 1]) { w++; }
	let a = AXIS[w];
	return f32(w) + (x - a) / (AXIS[w + 1] - a);
}
fn kelvinAt(lum: f32, axis: f32) -> f32 { return select(279.0 * sqrt(sqrt(lum) / axis), 2.7, lum == 0.0); }
fn zoneOf(lum: f32, axis: f32) -> i32 {
	let k = kelvinAt(lum, axis);
	if (k > 344.15) { return 0; }
	return select(2, 1, k > 232.15);
}
fn eccentric(r: ptr<function, u32>, modifier: i32) -> f32 {
	let roll = two(r) + modifier;
	if (roll <= 5) { return 0.0; }
	var lo = 0.4; var hi = 0.9;
	if (roll <= 7) { lo = 0.01; hi = 0.03; }
	else if (roll <= 9) { lo = 0.04; hi = 0.09; }
	else if (roll == 10) { lo = 0.1; hi = 0.35; }
	else if (roll == 11) { lo = 0.15; hi = 0.65; }
	return uni(r, lo, hi);
}
fn inclination(r: ptr<function, u32>) -> f32 {
	var flips = 0;
	var roll = two(r);
	while (roll == 12) { flips++; roll = two(r); }
	var angle = f32(d6(r));
	if (roll <= 6) { angle /= 2.0; }
	else if (roll == 8) { angle += f32(d6(r)); }
	else if (roll == 9) { angle = (angle + f32(d6(r))) * 3.0; angle += f32(d6(r)); }
	else if (roll == 10) { angle = (angle + 1.0) * 5.0; angle += f32(d6(r)); }
	else if (roll == 11) { angle = (angle + f32(two(r))) * 5.0; angle -= f32(d6(r)); }
	return select(angle, 180.0 - angle, (flips & 1) == 1);
}
fn systemStream(h: u32) -> u32 { return create(done(sd(h))); }
