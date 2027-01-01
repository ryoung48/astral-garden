const veilLayers = {
	HAZE: { scale: 2, octaves: 8, rough: 0.55, salt: 4 },
	STREAKS: { scale: 5.2, octaves: 11, rough: 0.6, salt: 5 },
} as const

const veil = `
uniform float uHeat;
uniform vec3 uGlow[4];
uniform float uScale;
uniform float uStretch;
uniform float uFold;

void place(vec3 p) {
	vec3 flat_ = vec3(p.x, p.y * uStretch, p.z);
	vec3 bent = flat_ + uFold * warp(flat_, 1.3, 6, 1.0);
	float shear = p.y * 1.4 * sqrt(max(0.0, 1.0 - p.y * p.y));
	spot[HAZE] = bent * uScale * 0.5;
	spot[STREAKS] = (bent + vec3(shear, 0.0, shear)) * uScale * 0.5;
}

Surface surface(vec3 p) {
	float haze = share(HAZE);
	float streaks = share(STREAKS);
	float deck = clamp(0.5 + 1.35 * (0.45 * haze + 0.55 * streaks - 0.5), 0.0, 1.0);
	float ember = sqrt(uHeat) * smoothstep(0.95, 0.15, deck);
	return Surface(mix(ramp(deck), uGlow[1], 0.3 * ember), 0.25 * (deck - 0.5), 0.42 * ember, 0.0);
}
`

const bandedLayers = {
	LANES: { scale: 1, octaves: 1, rough: 0.5, salt: 0 },
	THIN_LANES: { scale: 1, octaves: 1, rough: 0.5, salt: 0 },
	HUES: { scale: 1, octaves: 1, rough: 0.5, salt: 0 },
	THIN_HUES: { scale: 1, octaves: 1, rough: 0.5, salt: 0 },
	STREAK: { scale: 2.2, octaves: 8, rough: 0.6, salt: 4 },
	CURL: { scale: 9, octaves: 6, rough: 0.6, salt: 5 },
} as const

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

const vec3 STIR[4] = vec3[](vec3(3.0, 0.06, 1.0), vec3(7.0, 0.035, 11.0), vec3(15.0, 0.02, 21.0), vec3(31.0, 0.011, 31.0));
float eye;
float ring;

void place(vec3 p) {
	eye = 0.0;
	ring = 0.0;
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
	for (int i = 0; i < 4; i++) q = stir(q, STIR[i].x, STIR[i].y * uChurn, STIR[i].z);
	spot[LANES] = vec3(q.y * uBands, 4.2, 0.5);
	spot[THIN_LANES] = vec3(q.y * uBands * 2.3, 14.6, 3.5);
	spot[HUES] = vec3(q.y * uBands * 0.6, 26.4, 0.5);
	spot[THIN_HUES] = vec3(q.y * uBands * 1.38, 45.2, 3.5);
	spot[STREAK] = vec3(q.x, q.y * 14.0, q.z);
	spot[CURL] = vec3(q.x, q.y * 3.0, q.z);
}

Surface surface(vec3 p) {
	float lane = 1.5 * field[LANES] + 0.9 * field[THIN_LANES];
	float streak = field[STREAK];
	float curl = field[CURL];
	float tone = clamp(0.5 + 0.95 * lane + 0.34 * streak + 0.2 * curl, 0.0, 1.0);
	vec3 color = ramp(tone);
	float hue = 1.5 * field[HUES] + 0.9 * field[THIN_HUES];
	color = mix(color, uStain * (0.75 + 0.5 * tone), clamp(0.5 * smoothstep(0.05, 0.5, hue), 0.0, 0.6));
	color = mix(color, uRamp[uRampCount - 1], ring * 0.45);
	color = mix(color, uStain * (0.9 + 0.5 * streak + 0.25 * curl), eye * 0.85);
	color *= 1.0 - 0.28 * smoothstep(0.7, 1.0, abs(p.y));
	float ember = uHeat * smoothstep(0.75, -0.15, tone + 0.45 * curl + 0.3 * streak);
	color = mix(color, mix(mix(uGlow[0], uGlow[1], smoothstep(0.0, 0.5, ember)), uGlow[2], smoothstep(0.5, 1.0, ember)), smoothstep(0.0, 0.5, ember));
	return Surface(color, 0.05 * (tone - 0.5), ember, 0.0);
}
`

const weatherLayers = {
	CLOUDS: { scale: 2.6, octaves: 9, rough: 0.56, salt: 64 },
	WISPS: { scale: 24, octaves: 5, rough: 0.6, salt: 65 },
} as const

const weather = `
uniform float uCover;
uniform float uThick;

float density;
float calm;

void gather(vec3 p) {
	vec3 q = p;
	density = 0.0;
	calm = 0.0;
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
		calm += exp(-pow(away / (radius * 0.07), 2.0)) * strength;
	}
	vec3 long_ = vec3(q.x, q.y * 2.2, q.z);
	spot[CLOUDS] = long_ + 0.75 * warp(long_, 2.2, 5, 60.0);
	spot[WISPS] = q;
}

float weather(vec3 p) {
	float body = field[CLOUDS];
	float wisps = field[WISPS];
	float high = asin(clamp(p.y, -1.0, 1.0));
	float banded = 0.14 * cos(high * 6.0) + 0.14 * exp(-pow(high / 0.13, 2.0)) - 0.25 * smoothstep(1.2, 1.5, abs(high));
	float air = mix(banded, 0.5 * smoothstep(0.45, 0.95, p.x) - 0.16, uLocked);
	float cover = body * 1.25 + air + density + wisps * 0.25 + uCover - 0.5;
	return smoothstep(0.0, 0.42, cover) * (1.0 - clamp(calm, 0.0, 1.0)) * uThick;
}
`

export const CLOUDY = {
	veil: { layers: veilLayers, glsl: veil },
	banded: { layers: bandedLayers, glsl: banded },
	weather: { layers: weatherLayers, glsl: weather },
}
