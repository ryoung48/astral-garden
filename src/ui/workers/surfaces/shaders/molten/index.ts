import { NOISE } from "@/ui/workers/surfaces/shaders/noise"

const layers = {
	WARM: { scale: 1.4, octaves: 10, rough: 0.58, salt: 4 },
	FLOW: { scale: 3.5, octaves: 12, rough: 0.66, salt: 5 },
	BASE: { scale: 2.4, octaves: 12, rough: 0.62, salt: 6 },
	FINE: { scale: 10, octaves: 10, rough: 0.68, salt: 7 },
} as const

const glsl = `
${NOISE.craters}
uniform float uScale;
uniform float uHeat;
uniform float uLakes;
uniform float uFlood;
uniform float uPlates;
uniform vec3 uGlow[4];

void place(vec3 p) {
	vec3 bent = p + 0.4 * warp(p, 1.8, 8, 1.0);
	vec3 fold = bent + 0.1 * warp(bent, 5.0, 7, 11.0);
	spot[WARM] = bent;
	spot[FLOW] = fold;
	spot[BASE] = bent;
	spot[FINE] = fold;
}

Surface surface(vec3 p) {
	vec3 fold = spot[FINE];
	float warm = share(WARM);
	float flow = share(FLOW);
	float base = share(BASE);
	float fine = share(FINE);
	float heat = mix(uHeat, uHeat * smoothstep(-0.1, 0.55, p.x + 0.35 * (base - 0.5)) * 1.25, uLocked);
	float open = smoothstep(0.92 - heat, 1.22 - heat, warm);
	float texel = 1.0 / uFinest;
	float seams = exp(-cellEdge(fold, uScale, 2.0) / max(0.02, texel * uScale * 0.3)) * (0.25 * min(1.0, heat * 6.0) + 0.75 * open)
		+ 0.75 * exp(-cellEdge(fold, uScale * 3.1, 3.0) / max(0.04, texel * uScale * 0.9)) * open;
	seams = max(seams, uPlates * (0.45 + 0.6 * fine) * exp(-cellEdge(fold, uScale * 1.5, 8.0) / max(0.035, texel * uScale * 0.45)));
	float pools = smoothstep(0.62, 0.7, warm * 0.55 + flow * 0.45) * uLakes * min(1.0, heat * 4.0);
	float molten = clamp(max(seams, pools * (0.55 + 0.45 * smoothstep(0.3, 0.7, fine))) * (0.6 + 0.6 * flow), 0.0, 1.0);
	float level = mix(0.3, 0.78, uFlood);
	float sea = step(0.001, uFlood) * (1.0 - smoothstep(level - 0.015, level + 0.015, 0.5 * base + 0.35 * flow + 0.15 * fine));
	float skin = clamp(0.36 + 1.1 * (warm - 0.5) + 0.7 * (flow - 0.5) + 0.6 * (fine - 0.5), 0.24, 0.95);
	molten = mix(molten, max(skin, 0.5 * seams), sea);
	Craters pits = craters(p, 0.0);
	vec3 color = ramp(clamp(0.55 * base + 0.45 * fine, 0.0, 1.0)) * (1.0 + clamp(pits.bright, -0.3, 0.3));
	vec3 hot = molten < 0.45 ? mix(uGlow[0], uGlow[1], molten / 0.45) : molten < 0.8 ? mix(uGlow[1], uGlow[2], (molten - 0.45) / 0.35) : mix(uGlow[2], uGlow[3], (molten - 0.8) / 0.2);
	float height = 0.1 * (base - 0.5) + 0.07 * (fine - 0.5) - 0.07 * molten + pits.height * (1.0 - smoothstep(0.05, 0.3, molten));
	return Surface(mix(color, hot, smoothstep(0.06, 0.4, molten)), height, smoothstep(0.05, 0.75, molten), 0.0);
}
`

export const MOLTEN = { layers, glsl }
