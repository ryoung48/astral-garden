const layers = {
	BASE: { scale: 1.9, octaves: 12, rough: 0.6, salt: 6 },
	FINE: { scale: 8, octaves: 10, rough: 0.66, salt: 7 },
	FLOW: { scale: 3.2, octaves: 9, rough: 0.6, salt: 5 },
} as const

const glsl = `
uniform float uVents;
uniform float uHeat;
uniform vec3 uFlow;
uniform vec3 uGlow[4];

void place(vec3 p) {
	vec3 bent = p + 0.35 * warp(p, 1.8, 7, 1.0);
	spot[BASE] = bent;
	spot[FINE] = bent;
	spot[FLOW] = bent + 0.12 * warp(bent, 4.0, 6, 11.0);
}

struct Vents { float height; float flow; float halo; float pit; float lava; };

void ventLayer(inout Vents sum, vec3 p, float scale, float ragged) {
	vec3 q = p * scale;
	vec3 base = floor(q);
	for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
		vec3 cell = base + vec3(x, y, z);
		vec3 id = cell + floor(scale * 31.0);
		vec3 roll = hash3(id);
		if (roll.x > uVents) continue;
		vec3 center = cell + 0.2 + 0.6 * hash3(id + 517.0);
		if (abs(length(center) - scale) > 0.5) continue;
		float size = mix(0.07, 0.2, roll.y * roll.y);
		float away = length(q - normalize(center) * scale) / size + ragged * 1.1;
		if (away > 5.0) continue;
		float pit = 1.0 - smoothstep(0.55, 0.75, away);
		sum.height += size / scale * (0.9 * exp(-away * 0.8) - 0.9 * pit);
		sum.flow = max(sum.flow, 0.9 - 0.9 * smoothstep(0.8, 3.4, away + ragged * 2.5));
		sum.halo = max(sum.halo, exp(-pow((away - 2.9) / 0.9, 2.0)) * step(0.4, roll.z));
		sum.pit = max(sum.pit, pit);
		sum.lava = max(sum.lava, (1.0 - smoothstep(0.3, 0.55, away)) * step(fract(roll.z * 7.0), 0.4 * uHeat));
	}
}

Surface surface(vec3 p) {
	float base = share(BASE);
	float fine = share(FINE);
	float flow = share(FLOW);
	Vents vents = Vents(0.0, 0.0, 0.0, 0.0, 0.0);
	float scale = 2.2;
	for (int i = 0; i < 3; i++) {
		ventLayer(vents, p, scale, 2.0 * (flow - 0.5));
		scale *= 1.9;
	}
	float plains = smoothstep(0.52, 0.66, 0.6 * flow + 0.4 * base);
	vec3 color = ramp(clamp(0.65 * base + 0.35 * fine, 0.0, 1.0));
	color = mix(color, uStain * (0.7 + 0.6 * fine), 0.6 * vents.halo);
	color = mix(color, uFlow * (0.6 + 0.8 * fine), max(0.55 * plains, 0.85 * vents.flow));
	color *= 1.0 - 0.6 * vents.pit;
	float molten = clamp(vents.lava * (0.35 + 0.9 * fine), 0.0, 1.0);
	vec3 hot = molten < 0.5 ? mix(uGlow[0], uGlow[1], molten * 2.0) : mix(uGlow[1], uGlow[2], molten * 2.0 - 1.0);
	float height = 0.12 * (base - 0.5) * (1.0 - 0.6 * plains) + 0.06 * (fine - 0.5) + 2.0 * vents.height;
	return Surface(mix(color, hot, smoothstep(0.1, 0.5, molten)), height, smoothstep(0.1, 0.8, molten), 0.0);
}
`

export const VOLCANIC = { layers, glsl }
