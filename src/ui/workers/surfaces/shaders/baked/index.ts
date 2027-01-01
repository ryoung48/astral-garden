import { NOISE } from "@/ui/workers/surfaces/shaders/noise"

const layers = {
	WARM: { scale: 1.4, octaves: 8, rough: 0.55, salt: 4 },
	BASE: { scale: 2.1, octaves: 12, rough: 0.62, salt: 6 },
	FINE: { scale: 9, octaves: 10, rough: 0.68, salt: 7 },
} as const

const glsl = `
${NOISE.craters}
uniform float uScale;
uniform float uCracks;
uniform float uHeat;
uniform vec3 uNight[2];
uniform vec3 uGlow[4];

void place(vec3 p) {
	vec3 bent = p + 0.35 * warp(p, 1.7, 7, 1.0);
	spot[WARM] = bent;
	spot[BASE] = bent;
	spot[FINE] = bent + 0.06 * warp(bent, 5.0, 6, 11.0);
}

Surface surface(vec3 p) {
	float warm = share(WARM);
	float base = share(BASE);
	float fine = share(FINE);
	float noon = mix(0.4, p.x, uLocked);
	float baked = smoothstep(-0.05, 0.6, noon + 0.5 * (base - 0.5));
	float texel = uScale / uFinest;
	float seam = exp(-cellEdge(spot[FINE], uScale, 2.0) / max(0.022, texel * 0.35));
	float crack = seam * uCracks * baked * smoothstep(0.3, 0.6, warm);
	Craters pits = craters(p, 0.5 * baked);
	float tone = clamp(0.6 * base + 0.4 * fine, 0.0, 1.0);
	vec3 color = mix(mix(uNight[0], uNight[1], tone), mix(uStain, ramp(tone), 0.45 + 0.55 * baked), smoothstep(-0.2, 0.25, noon + 0.3 * (warm - 0.5)));
	color *= (1.0 + clamp(pits.bright, -0.35, 0.5)) * (1.0 - 0.55 * crack);
	float reach = uHeat * smoothstep(0.95 - 0.5 * uHeat, 1.15 - 0.2 * uHeat, noon + 0.5 * (warm - 0.5));
	float molten = clamp(seam * reach * (0.6 + 0.8 * fine), 0.0, 1.0);
	vec3 hot = molten < 0.5 ? mix(uGlow[0], uGlow[1], molten * 2.0) : mix(uGlow[1], uGlow[2], molten * 2.0 - 1.0);
	float height = 0.11 * (base - 0.5) + 0.07 * (fine - 0.5) - 0.05 * crack + pits.height;
	return Surface(mix(color, hot, smoothstep(0.08, 0.45, molten)), height, smoothstep(0.08, 0.8, molten), 0.0);
}
`

export const BAKED = { layers, glsl }
