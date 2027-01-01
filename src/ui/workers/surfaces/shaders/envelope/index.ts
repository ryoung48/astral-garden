const layers = {
	LANES: { scale: 1, octaves: 1, rough: 0.5, salt: 0 },
	THIN_LANES: { scale: 1, octaves: 1, rough: 0.5, salt: 0 },
	HAZE: { scale: 1.3, octaves: 7, rough: 0.52, salt: 4 },
	DECK: { scale: 2.3, octaves: 9, rough: 0.56, salt: 5 },
	WISPS: { scale: 5, octaves: 8, rough: 0.58, salt: 6 },
} as const

const glsl = `
uniform float uHeat;
uniform vec3 uGlow[4];
uniform float uBands;
uniform float uLanes;
uniform float uBroken;
uniform float uGale;
uniform float uMurk;

float eye;
float ring;

void place(vec3 p) {
	eye = 0.0;
	ring = 0.0;
	vec3 q = p;
	if (uGale > 0.0) {
		vec3 roll = hash3(vec3(70.0, 3.0, 1.0));
		vec3 center = normalize(uGlobe * vec3(roll.x * 0.7 - 0.45, roll.y * 0.8 - 0.4, 0.9));
		vec3 offset = p - center;
		offset.y *= 1.5;
		float away = length(offset) / uGale;
		q = turnAround(q, center, (center.y > 0.0 ? 1.0 : -1.0) * 4.5 * exp(-away * away * 0.8));
		eye = 1.0 - smoothstep(0.5, 1.05, away);
		ring = exp(-pow((away - 1.05) / 0.25, 2.0));
	}
	vec3 flat_ = vec3(q.x, q.y * 2.2, q.z);
	vec3 bend = warp(flat_, 1.5, 5, 1.0);
	float high = q.y + 0.07 * bend.y;
	spot[LANES] = vec3(high * uBands, 4.2, 0.5);
	spot[THIN_LANES] = vec3(high * uBands * 2.1, 14.6, 3.5);
	spot[HAZE] = flat_ + 0.5 * bend;
	spot[DECK] = vec3(q.x, q.y * 1.8, q.z) + 0.6 * bend;
	spot[WISPS] = vec3(q.x, q.y * 5.0, q.z) + 0.5 * bend;
}

Surface surface(vec3 p) {
	float lane = 1.5 * field[LANES] + 0.6 * field[THIN_LANES];
	float haze = field[HAZE];
	float wisps = field[WISPS];
	float tone = clamp(0.5 + uLanes * lane + 0.4 * haze + 0.16 * wisps, 0.0, 1.0);
	tone = mix(tone, 0.55 + 0.1 * haze, uMurk);
	float deck = smoothstep(-0.12, 0.22, field[DECK] + 0.3 * lane * uLanes + 0.25 * wisps);
	tone = mix(tone, mix(0.3 * tone, 0.82 + 0.18 * deck, deck), uBroken);
	vec3 color = ramp(tone);
	color = mix(color, ramp(1.0), ring * 0.55);
	color = mix(color, uStain * (0.9 + 0.6 * wisps + 0.4 * haze), eye * 0.85);
	float cap = uLocked * smoothstep(0.5, 0.8, p.x + 0.35 * field[DECK] + 0.15 * wisps);
	color = mix(color, ramp(0.9 + 0.3 * haze), cap * 0.9);
	float ember = uHeat * smoothstep(0.75, 0.1, tone + 0.4 * haze + 0.3 * wisps) * (1.0 - 0.8 * cap);
	color = mix(color, mix(uGlow[0], uGlow[1], 0.7 * ember), 0.6 * smoothstep(0.0, 0.7, ember));
	return Surface(color, 0.12 * (tone - 0.5) * (1.0 - uMurk) + 0.1 * cap, 0.5 * ember, 0.0);
}
`

export const ENVELOPE = { layers, glsl }
