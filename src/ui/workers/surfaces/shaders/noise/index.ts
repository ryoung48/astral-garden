import type { Layer } from "@/ui/workers/surfaces/types"

const MODES = { plain: 0, ridged: 1, eroded: 2 }

const glsl = `
uniform uint uSeed;
uniform float uFinest;

struct Surface { vec3 color; float height; float mask; float raw; };

vec3 hash3(vec3 at) {
	uvec3 v = uvec3(ivec3(floor(at))) + uvec3(uSeed, uSeed * 7u + 13u, uSeed * 3u + 5u);
	v = v * 1664525u + 1013904223u;
	v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
	v ^= v >> 16u;
	v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
	return vec3(v >> 8u) / 16777216.0;
}

float corner(vec3 cell, vec3 f, vec3 at) {
	return dot(hash3(cell + at) * 2.0 - 1.0, f - at);
}

float noise(vec3 p) {
	vec3 i = floor(p);
	vec3 f = p - i;
	vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
	return 1.6 * mix(
		mix(mix(corner(i, f, vec3(0, 0, 0)), corner(i, f, vec3(1, 0, 0)), u.x), mix(corner(i, f, vec3(0, 1, 0)), corner(i, f, vec3(1, 1, 0)), u.x), u.y),
		mix(mix(corner(i, f, vec3(0, 0, 1)), corner(i, f, vec3(1, 0, 1)), u.x), mix(corner(i, f, vec3(0, 1, 1)), corner(i, f, vec3(1, 1, 1)), u.x), u.y),
		u.z
	);
}

const mat3 TURN = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);

vec3 drift(vec3 p) {
	vec3 i = floor(p);
	vec3 f = p - i;
	vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
	return mix(
		mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), u.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), u.x), u.y),
		mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), u.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), u.x), u.y),
		u.z
	) * 2.0 - 1.0;
}

vec3 warp(vec3 p, float scale, int octaves, float salt) {
	vec3 q = p * scale + salt * vec3(17.3, -11.7, 29.1);
	vec3 sum = vec3(0.0);
	float gain = 0.42;
	for (int i = 0; i < octaves; i++) {
		if (scale > uFinest) break;
		sum += gain * drift(q);
		q = TURN * q * 2.03;
		scale *= 2.03;
		gain *= 0.5;
	}
	return sum;
}

float cellEdge(vec3 p, float scale, float salt) {
	vec3 q = p * scale + salt * vec3(17.3, -11.7, 29.1);
	vec3 base = floor(q);
	float first = 1e3;
	float second = 1e3;
	for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
		vec3 cell = base + vec3(x, y, z);
		float away = length(q - cell - hash3(cell));
		if (away < first) { second = first; first = away; } else second = min(second, away);
	}
	return 0.5 * (second - first);
}

vec3 turnAround(vec3 p, vec3 axis, float angle) {
	return p * cos(angle) + cross(axis, p) * sin(angle) + axis * dot(axis, p) * (1.0 - cos(angle));
}
`

const survey = (layers: Record<string, Layer>) => {
	const rows = Object.entries(layers)
	return `
const int LAYERS = ${rows.length};
${rows.map(([name], index) => `const int ${name} = ${index};`).join("\n")}
const vec4 LAYER[LAYERS] = vec4[](${rows.map(([, { scale, octaves, rough, salt }]) => `vec4(${scale}, ${octaves}, ${rough}, ${salt})`).join(", ")});
const int MODE[LAYERS] = int[](${rows.map(([, { mode }]) => MODES[mode ?? "plain"]).join(", ")});
vec3 spot[LAYERS];
float field[LAYERS];

void survey() {
	for (int layer = 0; layer < LAYERS; layer++) {
		vec4 row = LAYER[layer];
		int mode = MODE[layer];
		int octaves = int(row.y);
		float scale = row.x;
		vec3 q = spot[layer] * scale + row.w * vec3(17.3, -11.7, 29.1);
		float sum = 0.0;
		float gain = 0.5;
		float past = mode == ${MODES.ridged} ? 1.0 : 0.0;
		for (int i = 0; i < octaves; i++) {
			if (scale > uFinest) break;
			float n = noise(q);
			if (mode == ${MODES.ridged}) {
				n = (1.0 - abs(n)) * (1.0 - abs(n));
				sum += n * gain * past;
				past = n;
			} else if (mode == ${MODES.eroded}) {
				past += abs(n) * 1.4;
				sum += gain * n / (1.0 + past * 0.5);
			} else {
				sum += gain * n;
			}
			q = TURN * q * 2.03;
			scale *= 2.03;
			gain *= row.z;
		}
		field[layer] = sum;
	}
}

float share(int layer) {
	return clamp(0.5 + 0.95 * field[layer], 0.0, 1.0);
}
`
}

const craters = `
uniform float uPits;
uniform float uWear;

struct Craters { float height; float bright; };

void craterLayer(inout Craters sum, vec3 p, float scale, float wear, float flood) {
	vec3 q = p * scale;
	vec3 base = floor(q);
	for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
		vec3 cell = base + vec3(x, y, z);
		vec3 id = cell + floor(scale * 31.0);
		vec3 roll = hash3(id);
		if (roll.x > uPits) continue;
		vec3 center = cell + hash3(id + 517.0);
		if (abs(length(center) - scale) > 0.5) continue;
		vec3 offset = q - normalize(center) * scale;
		float size = mix(0.18, 0.42, roll.y);
		float away = length(offset) / size;
		if (away > 4.0) continue;
		float radius = size / scale;
		float age = roll.z;
		float kept = 1.0 - flood * step(0.3, age);
		float worn = clamp(age * wear, 0.0, 0.92);
		float wide = smoothstep(0.02, 0.09, radius);
		float depth = 2.0 * radius * mix(0.2, 0.07, wide) * (1.0 - worn);
		float rim = 2.0 * radius * mix(0.04, 0.025, wide) * (1.0 - worn * 0.85);
		sum.height += kept * (away < 1.0
			? -depth + (depth + rim) * mix(away * away, smoothstep(0.35, 1.0, away), wide) + wide * depth * 0.45 * exp(-pow(away / 0.16, 2.0))
			: rim * pow(away, -3.0) * (1.0 - smoothstep(2.5, 4.0, away)));
		float fresh = 1.0 - smoothstep(0.0, 0.1, age);
		float rays = smoothstep(0.1, 0.5, noise(normalize(offset) * 4.0 + id));
		sum.bright += kept * (fresh * 0.5 * (away < 1.0 ? 0.6 : rays * pow(away, -1.2) * (1.0 - smoothstep(3.0, 4.0, away)))
			- 0.12 * (1.0 - worn) * (1.0 - smoothstep(0.5, 0.95, away)) + 0.1 * (1.0 - worn) * exp(-pow((away - 1.0) / 0.14, 2.0)));
	}
}

Craters craters(vec3 p, float flood) {
	Craters sum = Craters(0.0, 0.0);
	float scale = 2.5;
	for (int i = 0; i < 6; i++) {
		if (scale > uFinest * 0.8) break;
		craterLayer(sum, p, scale, uWear * (1.0 + float(i) * 0.08), flood);
		scale *= 2.0;
	}
	sum.height *= 14.0;
	return sum;
}
`

export const NOISE = { glsl, survey, craters }
