const veil = `
uniform float uScale;
uniform float uStretch;
uniform float uFold;

Surface surface(vec3 p) {
	vec3 flat_ = vec3(p.x, p.y * uStretch, p.z);
	vec3 bent = flat_ + uFold * warp(flat_, 1.3, 6, 1.0);
	float shear = p.y * 1.4 * sqrt(max(0.0, 1.0 - p.y * p.y));
	float haze = unit(bent, uScale, 8, 0.55, 4.0);
	float streaks = unit(bent + vec3(shear, 0.0, shear), uScale * 2.6, 11, 0.6, 5.0);
	float deck = clamp(0.5 + 1.35 * (0.45 * haze + 0.55 * streaks - 0.5), 0.0, 1.0);
	return Surface(ramp(deck), 0.25 * (deck - 0.5), 0.0, 0.0);
}
`

const banded = `
uniform float uHeat;
uniform vec3 uGlow[4];
uniform float uBands;
uniform float uChurn;
uniform float uStorms;

vec3 stir(vec3 p, float scale, float amount, float salt) {
	vec3 flow = warp(vec3(p.x, p.y * 1.6, p.z), scale, 3, salt);
	return normalize(p + amount * cross(p, flow));
}

float belts(float at, float salt) {
	return noise(vec3(at, salt * 3.7 + 0.5, 0.5)) * 0.75 + noise(vec3(at * 2.3, salt * 5.1 + 9.5, 3.5)) * 0.45;
}

Surface surface(vec3 p) {
	float eye = 0.0;
	float ring = 0.0;
	vec3 q = p;
	for (int i = 0; i < 9; i++) {
		vec3 roll = hash3(vec3(float(i), 70.0, 3.0));
		if (i > 0 && roll.z > uStorms) continue;
		float size = i == 0 ? mix(0.1, 0.2, roll.z) * step(roll.x, uStorms) : mix(0.025, 0.07, roll.x * roll.x);
		if (size == 0.0) continue;
		float around = hash3(vec3(float(i), 71.0, 5.0)).x * 6.2831853;
		float high = (roll.y - 0.5) * 1.3;
		vec3 center = vec3(cos(around) * sqrt(1.0 - high * high), high, sin(around) * sqrt(1.0 - high * high));
		vec3 offset = p - center;
		offset.y *= 1.7;
		float away = length(offset) / size;
		if (dot(p, center) < 0.0) continue;
		q = turnAround(q, center, (high > 0.0 ? 1.0 : -1.0) * 5.0 * exp(-away * away * 0.9));
		float body = 1.0 - smoothstep(0.75, 1.0, away + 0.12 * noise(q * 30.0));
		eye = max(eye, body);
		ring = max(ring, exp(-pow((away - 1.05) / 0.16, 2.0)));
	}
	q = stir(q, 3.0, 0.06 * uChurn, 1.0);
	q = stir(q, 7.0, 0.035 * uChurn, 11.0);
	q = stir(q, 15.0, 0.02 * uChurn, 21.0);
	q = stir(q, 31.0, 0.011 * uChurn, 31.0);
	float lane = belts(q.y * uBands, 1.0);
	float streak = fbm(vec3(q.x, q.y * 14.0, q.z), 2.2, 8, 0.6, 4.0);
	float curl = fbm(vec3(q.x, q.y * 3.0, q.z), 9.0, 6, 0.6, 5.0);
	float tone = clamp(0.5 + 0.95 * lane + 0.34 * streak + 0.2 * curl, 0.0, 1.0);
	vec3 color = ramp(tone);
	float hue = belts(q.y * uBands * 0.6, 7.0);
	color = mix(color, uStain * (0.75 + 0.5 * tone), clamp(0.5 * smoothstep(0.05, 0.5, hue), 0.0, 0.6));
	color = mix(color, uRamp[uRampCount - 1], ring * 0.45);
	color = mix(color, uStain * (0.9 + 0.5 * streak + 0.25 * curl), eye * 0.85);
	color *= 1.0 - 0.28 * smoothstep(0.7, 1.0, abs(p.y));
	float ember = uHeat * smoothstep(0.75, -0.15, tone + 0.45 * curl + 0.3 * streak);
	color = mix(color, mix(mix(uGlow[0], uGlow[1], smoothstep(0.0, 0.5, ember)), uGlow[2], smoothstep(0.5, 1.0, ember)), smoothstep(0.0, 0.5, ember));
	return Surface(color, 0.05 * (tone - 0.5), ember, 0.0);
}
`

const weather = `
uniform float uCover;
uniform float uThick;

float weather(vec3 p) {
	vec3 q = p;
	float density = 0.0;
	float eye = 0.0;
	for (int i = 0; i < 6; i++) {
		vec3 roll = hash3(vec3(float(i), 90.0, 1.0));
		float around = roll.x * 6.2831853;
		float high = (roll.y > 0.5 ? 1.0 : -1.0) * mix(0.25, 0.8, fract(roll.y * 2.0));
		vec3 center = vec3(cos(around) * sqrt(1.0 - high * high), high, sin(around) * sqrt(1.0 - high * high));
		float strength = mix(0.35, 1.0, roll.z) * mix(1.0, 0.3, uLocked);
		float radius = 0.16 + 0.12 * strength;
		float away = acos(clamp(dot(q, center), -1.0, 1.0));
		float near = exp(-away / radius * 2.2);
		q = turnAround(q, center, -sign(high) * strength * 4.5 * near);
		density += near * strength * 0.5;
		eye += exp(-pow(away / (radius * 0.07), 2.0)) * strength;
	}
	vec3 long_ = vec3(q.x, q.y * 2.2, q.z);
	float body = fbm(long_ + 0.75 * warp(long_, 2.2, 5, 60.0), 2.6, 9, 0.56, 64.0);
	float wisps = fbm(q, 24.0, 5, 0.6, 65.0);
	float high = asin(clamp(p.y, -1.0, 1.0));
	float banded = 0.14 * cos(high * 6.0) + 0.14 * exp(-pow(high / 0.13, 2.0)) - 0.25 * smoothstep(1.2, 1.5, abs(high));
	float air = mix(banded, 0.5 * smoothstep(0.45, 0.95, p.x) - 0.16, uLocked);
	float cover = body * 1.25 + air + density + wisps * 0.25 + uCover - 0.5;
	return smoothstep(0.0, 0.42, cover) * (1.0 - clamp(eye, 0.0, 1.0)) * uThick;
}
`

export const CLOUDY = { veil, banded, weather }
