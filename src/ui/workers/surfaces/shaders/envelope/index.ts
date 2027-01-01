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
uniform float uMurk;

void place(vec3 p) {
	vec3 flat_ = vec3(p.x, p.y * 2.2, p.z);
	vec3 bend = warp(flat_, 1.5, 5, 1.0);
	float high = p.y + 0.07 * bend.y;
	spot[LANES] = vec3(high * uBands, 4.2, 0.5);
	spot[THIN_LANES] = vec3(high * uBands * 2.1, 14.6, 3.5);
	spot[HAZE] = flat_ + 0.5 * bend;
	spot[DECK] = vec3(p.x, p.y * 1.8, p.z) + 0.6 * bend;
	spot[WISPS] = vec3(p.x, p.y * 5.0, p.z) + 0.5 * bend;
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
	float cap = uLocked * smoothstep(0.5, 0.8, p.x + 0.35 * field[DECK] + 0.15 * wisps);
	color = mix(color, ramp(0.9 + 0.3 * haze), cap * 0.9);
	float ember = uHeat * smoothstep(0.75, 0.1, tone + 0.4 * haze + 0.3 * wisps) * (1.0 - 0.8 * cap);
	color = mix(color, mix(uGlow[0], uGlow[1], 0.7 * ember), 0.6 * smoothstep(0.0, 0.7, ember));
	return Surface(color, 0.12 * (tone - 0.5) * (1.0 - uMurk) + 0.1 * cap, 0.5 * ember, 0.0);
}
`

export const ENVELOPE = { layers, glsl }
