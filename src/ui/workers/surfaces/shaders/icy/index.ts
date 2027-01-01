import { NOISE } from "@/ui/workers/surfaces/shaders/noise"

const layers = {
	YOUNG: { scale: 1.3, octaves: 6, rough: 0.5, salt: 2 },
	BASE: { scale: 2, octaves: 12, rough: 0.6, salt: 4 },
	FINE: { scale: 8, octaves: 10, rough: 0.66, salt: 5 },
	WIDE: { scale: 1.7, octaves: 6, rough: 0.45, salt: 7 },
	MIDDLE: { scale: 2.6, octaves: 6, rough: 0.45, salt: 8 },
	THIN: { scale: 4.6, octaves: 6, rough: 0.45, salt: 9 },
	CHAOS: { scale: 2.2, octaves: 9, rough: 0.6, salt: 10 },
	MIDDLE_GAPS: { scale: 2.1, octaves: 1, rough: 0.5, salt: 2 },
	THIN_GAPS: { scale: 2.7, octaves: 1, rough: 0.5, salt: 4 },
} as const

const glsl = `
${NOISE.craters}
uniform float uCracks;

float vein(float value, float width) {
	return exp(-pow(value / width, 2.0));
}

void place(vec3 p) {
	vec3 bent = p + 0.4 * warp(p, 1.5, 4, 1.0);
	spot[YOUNG] = bent;
	spot[BASE] = bent;
	spot[WIDE] = bent;
	spot[MIDDLE] = bent;
	spot[THIN] = bent;
	spot[CHAOS] = bent;
	spot[FINE] = p;
	spot[MIDDLE_GAPS] = p;
	spot[THIN_GAPS] = p;
}

Surface surface(vec3 p) {
	float young = smoothstep(-0.2, 0.1, field[YOUNG] + uCracks - 0.5);
	float base = share(BASE);
	float fine = share(FINE);
	float wide = field[WIDE];
	float middle = field[MIDDLE];
	float thin = field[THIN];
	float lines = max(vein(wide, 0.011), max(0.8 * vein(middle, 0.009) * smoothstep(-0.1, 0.15, 2.0 * field[MIDDLE_GAPS]), 0.6 * vein(thin, 0.011) * smoothstep(0.0, 0.25, 2.0 * field[THIN_GAPS])));
	float halo = max(vein(wide, 0.05), 0.6 * vein(middle, 0.04));
	float chaos = smoothstep(0.14, 0.3, field[CHAOS]) * young;
	Craters pits = craters(p, young);
	vec3 color = ramp(clamp(0.6 * base + 0.4 * fine, 0.0, 1.0));
	color = mix(color, uStain, clamp(young * (0.75 * lines + 0.3 * halo) + 0.4 * chaos * (0.4 + 0.6 * fine) + 0.3 * (1.0 - young) * fine, 0.0, 0.85));
	color *= 1.0 + clamp(pits.bright, -0.3, 0.4);
	float height = 0.05 * (base - 0.5) + 0.06 * (fine - 0.5) * (1.0 + chaos) + young * (0.02 * halo - 0.02 * lines) + 0.8 * pits.height;
	return Surface(color, height, 0.0, 0.0);
}
`

export const ICY = { layers, glsl }
