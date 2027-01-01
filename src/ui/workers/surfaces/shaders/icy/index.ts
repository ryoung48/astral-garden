import { NOISE } from "@/ui/workers/surfaces/shaders/noise"

const glsl = `
${NOISE.craters}
uniform float uCracks;

float vein(float value, float width) {
	return exp(-pow(value / width, 2.0));
}

Surface surface(vec3 p) {
	vec3 bent = p + 0.4 * warp(p, 1.5, 4, 1.0);
	float young = smoothstep(-0.2, 0.1, fbm(bent, 1.3, 6, 0.5, 2.0) + uCracks - 0.5);
	float base = unit(bent, 2.0, 12, 0.6, 4.0);
	float fine = unit(p, 8.0, 10, 0.66, 5.0);
	float wide = fbm(bent, 1.7, 6, 0.45, 7.0);
	float middle = fbm(bent, 2.6, 6, 0.45, 8.0);
	float thin = fbm(bent, 4.6, 6, 0.45, 9.0);
	float lines = max(vein(wide, 0.011), max(0.8 * vein(middle, 0.009) * smoothstep(-0.1, 0.15, noise(p * 2.1 + 40.0)), 0.6 * vein(thin, 0.011) * smoothstep(0.0, 0.25, noise(p * 2.7 + 80.0))));
	float halo = max(vein(wide, 0.05), 0.6 * vein(middle, 0.04));
	float chaos = smoothstep(0.14, 0.3, fbm(bent, 2.2, 9, 0.6, 10.0)) * young;
	Craters pits = craters(p, young);
	vec3 color = ramp(clamp(0.6 * base + 0.4 * fine, 0.0, 1.0));
	color = mix(color, uStain, clamp(young * (0.75 * lines + 0.3 * halo) + 0.4 * chaos * (0.4 + 0.6 * fine) + 0.3 * (1.0 - young) * fine, 0.0, 0.85));
	color *= 1.0 + clamp(pits.bright, -0.3, 0.4);
	float height = 0.05 * (base - 0.5) + 0.06 * (fine - 0.5) * (1.0 + chaos) + young * (0.02 * halo - 0.02 * lines) + 0.8 * pits.height;
	return Surface(color, height, 0.0, 0.0);
}
`

export const ICY = { glsl }
