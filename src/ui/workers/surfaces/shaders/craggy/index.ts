import { COLOR } from "@/ui/workers/surfaces/shaders/color"
import { NOISE } from "@/ui/workers/surfaces/shaders/noise"

const layers = {
	TONE: { scale: 2.2, octaves: 9, rough: 0.62, salt: 81 },
	GRIT: { scale: 7, octaves: 6, rough: 0.66, salt: 82 },
} as const

const glsl = `#version 300 es
precision highp float;
precision highp int;
uniform float uPixels;
uniform float uReach;
uniform mat3 uGlobe;
uniform vec3 uStar;
uniform float uGirth;
uniform float uWaist;
uniform float uPits;
uniform float uFill;
uniform float uPower;
uniform float uSunlight;
out vec4 pixel;
${NOISE.glsl}
${NOISE.survey(layers)}
${COLOR.ramp}
${COLOR.linear}
const int FACETS = 12;
const int PITS = 20;
const int STEPS = 72;
const int SHADOW_STEPS = 20;
const float FAR = 1.15;
vec4 lobes[3];
vec4 facets[FACETS];
vec4 pits[PITS];

float join(float a, float b, float soft) {
	float near = max(soft - abs(a - b), 0.0) / soft;
	return min(a, b) - near * near * soft * 0.25;
}

vec3 direction(vec3 roll) {
	float high = roll.x * 2.0 - 1.0;
	float around = roll.y * 6.2831853;
	return vec3(vec2(cos(around), sin(around)) * sqrt(1.0 - high * high), high);
}

float hull(vec3 p) {
	float gap = 1e3;
	for (int i = 0; i < 3; i++) gap = join(gap, length((p - lobes[i].xyz) * vec3(1.0, 1.15, 1.0)) - lobes[i].w, 0.16);
	for (int i = 0; i < FACETS; i++) gap = -join(-gap, facets[i].w - dot(p, facets[i].xyz), 0.07);
	return gap;
}

float body(vec3 p) {
	float gap = hull(p) - 0.07 * noise(p * 2.3) - 0.03 * noise(p * 5.1 + 9.0);
	for (int i = 0; i < PITS; i++) {
		float size = pits[i].w;
		float away = length(p - pits[i].xyz) / size;
		if (away > 1.6) continue;
		gap += size * (away < 1.0 ? 0.3 - 0.36 * away * away : -0.06 * (1.0 - smoothstep(1.0, 1.6, away)));
	}
	return gap;
}

void form() {
	vec3 ends = hash3(vec3(1, 5, 9));
	vec3 middle = hash3(vec3(2, 5, 9));
	float front = uGirth * mix(0.8, 1.0, ends.x);
	float back = uGirth * mix(0.55, 0.95, ends.y);
	lobes[0] = vec4(0.97 - front, 0.0, 0.1 * (ends.z - 0.5), front);
	lobes[1] = vec4(back - 0.97, 0.12 * (middle.x - 0.5), 0.3 * (middle.y - 0.5), back);
	lobes[2] = vec4(0.3 * (middle.z - 0.5), 0.0, 0.2 * (ends.x - 0.5), uGirth * mix(1.05, 0.55, uWaist * uWaist));
	for (int i = 0; i < FACETS; i++) {
		vec3 roll = hash3(vec3(i, 31, 3));
		vec3 way = direction(roll);
		facets[i] = vec4(way, length(way * vec3(0.95, uGirth * 0.9, uGirth)) * mix(0.72, 1.0, roll.z));
	}
	for (int i = 0; i < PITS; i++) {
		vec3 roll = hash3(vec3(i, 47, 7));
		vec3 way = direction(roll);
		vec3 at = vec3((hash3(vec3(i, 53, 7)).x - 0.5) * 1.3, 0.0, 0.0) + way * 0.05;
		for (int step = 0; step < 4; step++) at -= way * hull(at);
		float size = mix(0.05, 0.32, pow(roll.z, 2.5));
		pits[i] = vec4(at, hash3(vec3(i, 59, 7)).x < uPits ? size : 1e-4);
	}
}

void main() {
	vec2 disc = (gl_FragCoord.xy / uPixels * 2.0 - 1.0) * uReach * vec2(1.0, -1.0);
	if (length(disc) > uReach) discard;
	float unit = 2.0 * uReach / uPixels;
	form();

	vec3 from = uGlobe * vec3(disc, FAR);
	vec3 ahead = uGlobe * vec3(0.0, 0.0, -1.0);
	vec3 star = uGlobe * uStar;
	float gone = 0.0;
	float nearest = 1e3;
	vec3 p = from;
	for (int step = 0; step < STEPS && gone < 2.0 * FAR; step++) {
		vec3 at = from + ahead * gone;
		float gap = body(at);
		if (gap < nearest) {
			nearest = gap;
			p = at;
		}
		if (gap < unit * 0.15) break;
		gone += max(gap * 0.75, unit * 0.15);
	}
	float cover = clamp(1.15 - nearest / unit, 0.0, 1.0);
	if (cover == 0.0) discard;

	float wide = max(unit, 0.004);
	vec3 normal = vec3(0.0);
	float grit = 0.0;
	for (int i = 0; i < 4; i++) {
		vec3 way = vec3(i == 0 || i == 3 ? 1.0 : -1.0, i == 2 || i == 3 ? 1.0 : -1.0, i == 1 || i == 3 ? 1.0 : -1.0);
		vec3 at = p + way * wide;
		spot[TONE] = at;
		spot[GRIT] = at;
		survey();
		grit = field[GRIT];
		normal += way * (body(at) - 0.035 * grit);
	}
	normal = normalize(normal);

	float lit = 1.0;
	float away = 0.03;
	for (int step = 0; step < SHADOW_STEPS && away < 1.2; step++) {
		float gap = body(p + normal * 0.015 + star * away);
		lit = min(lit, 0.5 + 9.0 * gap / away);
		if (lit <= 0.0) break;
		away += clamp(gap, 0.025, 0.15);
	}
	lit = smoothstep(0.0, 1.0, lit);

	float hollow = 0.0;
	for (int i = 0; i < PITS; i++) hollow = max(hollow, 1.0 - smoothstep(0.3, 1.0, length(p - pits[i].xyz) / pits[i].w));
	vec3 color = linear(ramp(0.7 * share(TONE) + 0.3 * share(GRIT))) * (1.0 - 0.25 * hollow);
	float direct = max(0.0, dot(normal, star)) * lit * uSunlight;
	color = pow(clamp(color * (uFill + uPower * direct), 0.0, 1.0), vec3(1.0 / 2.2));
	pixel = vec4(color * cover, cover);
}
`

export const CRAGGY = { glsl }
