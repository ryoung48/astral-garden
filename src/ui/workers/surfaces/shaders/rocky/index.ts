import { NOISE } from "@/ui/workers/surfaces/shaders/noise"

const layers = {
	BASE: { scale: 1.7, octaves: 12, rough: 0.6, salt: 4 },
	FINE: { scale: 9, octaves: 10, rough: 0.68, salt: 5 },
	PLAINS: { scale: 1.3, octaves: 8, rough: 0.5, salt: 6 },
} as const

const glsl = `
${NOISE.craters}
uniform float uPlains;

void place(vec3 p) {
	vec3 bent = p + 0.35 * warp(p, 1.6, 4, 1.0);
	spot[BASE] = bent;
	spot[FINE] = p;
	spot[PLAINS] = bent;
}

Surface surface(vec3 p) {
	float base = share(BASE);
	float fine = share(FINE);
	float plains = smoothstep(0.08, 0.24, -field[PLAINS] + (uPlains - 0.5) * 0.5);
	Craters pits = craters(p, plains);
	vec3 color = ramp(clamp(0.62 * base + 0.38 * fine, 0.0, 1.0));
	color = mix(color, uRamp[0] * (0.85 + 0.4 * fine), plains * 0.6);
	color *= 1.0 + clamp(pits.bright, -0.4, 0.9);
	float height = 0.12 * (base - 0.5) * (1.0 - plains) + 0.06 * (fine - 0.5) * (1.0 - 0.6 * plains) - 0.03 * plains + pits.height;
	return Surface(color, height, 0.0, 0.0);
}
`

export const ROCKY = { layers, glsl }
