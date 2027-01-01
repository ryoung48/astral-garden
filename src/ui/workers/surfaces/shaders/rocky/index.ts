import { NOISE } from "@/ui/workers/surfaces/shaders/noise"

const glsl = `
${NOISE.craters}
uniform float uPlains;

Surface surface(vec3 p) {
	vec3 bent = p + 0.35 * warp(p, 1.6, 4, 1.0);
	float base = unit(bent, 1.7, 12, 0.6, 4.0);
	float fine = unit(p, 9.0, 10, 0.68, 5.0);
	float plains = smoothstep(0.08, 0.24, -fbm(bent, 1.3, 8, 0.5, 6.0) + (uPlains - 0.5) * 0.5);
	Craters pits = craters(p, plains);
	vec3 color = ramp(clamp(0.62 * base + 0.38 * fine, 0.0, 1.0));
	color = mix(color, uRamp[0] * (0.85 + 0.4 * fine), plains * 0.6);
	color *= 1.0 + clamp(pits.bright, -0.4, 0.9);
	float height = 0.12 * (base - 0.5) * (1.0 - plains) + 0.06 * (fine - 0.5) * (1.0 - 0.6 * plains) - 0.03 * plains + pits.height;
	return Surface(color, height, 0.0, 0.0);
}
`

export const ROCKY = { glsl }
