const layers = {
	SWELL: { scale: 1.5, octaves: 9, rough: 0.54, salt: 5 },
	RIDGES: { scale: 5.5, octaves: 7, rough: 0.5, salt: 3, mode: "ridged" },
	RELIEF: { scale: 6, octaves: 9, rough: 0.58, salt: 2, mode: "eroded" },
	FINE: { scale: 10, octaves: 9, rough: 0.68, salt: 31 },
	RIFT: { scale: 1.3, octaves: 8, rough: 0.5, salt: 41 },
	SPLIT: { scale: 3.4, octaves: 7, rough: 0.5, salt: 42 },
	FLOW: { scale: 2.6, octaves: 9, rough: 0.6, salt: 34 },
} as const

const glsl = `
uniform float uShore;
uniform float uBasin;
uniform float uPlains;
uniform float uVents;
uniform float uRifts;
uniform float uFrost;
uniform float uIced;
uniform vec3 uSalt[2];
uniform vec3 uFlow;
uniform vec3 uCleft;
uniform vec3 uWater[4];
uniform vec3 uSnow[3];
uniform vec3 uIce[3];

struct Vents { float height; float flow; float halo; float pit; };

void place(vec3 p) {
	vec3 bend = warp(p, 1.9, 7, 1.0);
	spot[SWELL] = p + bend * 0.3;
	spot[RIDGES] = p + bend * 0.12;
	spot[RELIEF] = p + bend * 0.15;
	spot[FINE] = p;
	spot[RIFT] = p + bend * 0.2;
	spot[SPLIT] = p + bend * 0.12;
	spot[FLOW] = p + bend * 0.45;
}

Vents vents(vec3 p, float ragged) {
	Vents sum = Vents(0.0, 0.0, 0.0, 0.0);
	vec3 arc = normalize(hash3(vec3(77.0, 5.0, 2.0)) - 0.5);
	float scale = 2.1;
	for (int i = 0; i < 3; i++) {
		vec3 q = p * scale;
		vec3 base = floor(q);
		for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
			vec3 cell = base + vec3(x, y, z);
			vec3 id = cell + floor(scale * 31.0);
			vec3 roll = hash3(id);
			vec3 center = cell + 0.2 + 0.6 * hash3(id + 517.0);
			vec3 site = normalize(center);
			float chain = dot(site, arc) + 0.12 * sin(site.x * 5.0 + site.z * 3.0);
			if (roll.x > uVents * mix(1.0, 0.45 + 4.0 * exp(-pow(chain / 0.1, 2.0)), uRifts)) continue;
			if (abs(length(center) - scale) > 0.5) continue;
			float size = mix(0.06, 0.17, roll.y * roll.y);
			float away = length(q - normalize(center) * scale) / size + ragged;
			if (away > 5.0) continue;
			float pit = 1.0 - smoothstep(0.35, 0.55, away);
			sum.height += size / scale * (1.1 * exp(-away * 0.8) - 0.9 * pit);
			sum.flow = max(sum.flow, 0.9 - 0.9 * smoothstep(0.8, 3.6, away + ragged * 2.5));
			sum.halo = max(sum.halo, exp(-pow((away - 2.9) / 1.0, 2.0)) * step(0.4, roll.z));
			sum.pit = max(sum.pit, pit);
		}
		scale *= 1.9;
	}
	return sum;
}

Surface surface(vec3 p) {
	float fine = share(FINE);
	float flow = share(FLOW);
	float ridges = field[RIDGES];
	float swell = field[SWELL];
	float high = smoothstep(0.0, 0.5, swell);
	float raw = swell + 0.16 * field[RELIEF] + 0.3 * high * (ridges - 0.4);
	float rise = raw - uShore;
	float wet = 1.0 - smoothstep(0.0, 0.01, rise);

	float tone = clamp(0.5 + 0.8 * swell + 0.45 * field[RELIEF] + 0.5 * (fine - 0.5), 0.0, 1.0);
	vec3 ground = ramp(tone);
	float plains = smoothstep(0.0, 0.05, flow - 1.0 + 0.62 * uPlains) * (1.0 - 0.8 * high);
	ground = mix(ground, uFlow * (0.65 + 0.7 * fine), plains * 0.8);

	float bed = 1.0 - smoothstep(0.55 * uBasin, uBasin, rise + 0.1 * (fine - 0.5));
	float terrace = 0.5 + 0.5 * sin(rise / max(uBasin, 0.01) * 26.0);
	float tiles = exp(-cellEdge(spot[FLOW], 13.0, 46.0) / 0.035) * smoothstep(0.35, 0.6, fine);
	vec3 salt = mix(uSalt[0], uSalt[1], clamp(1.1 - rise / max(uBasin, 0.01) + 0.7 * (fine - 0.5), 0.0, 1.0));
	salt *= 1.0 - 0.16 * terrace * smoothstep(0.15, 0.6, rise / max(uBasin, 0.01)) - 0.2 * tiles;
	float salty = bed * step(0.001, uBasin);
	ground = mix(ground, salt, salty * 0.92);

	float wide = mix(0.006, 0.03, fine * fine) * (0.5 + flow);
	float rift = exp(-pow(field[RIFT] / wide, 2.0)) + 0.7 * exp(-pow(field[SPLIT] / (wide * 0.9), 2.0)) * smoothstep(0.4, 0.6, flow);
	float shoulder = exp(-pow(field[RIFT] / (wide * 4.0), 2.0));
	rift = clamp(rift, 0.0, 1.0) * uRifts;
	ground = mix(ground, uCleft, 0.4 * shoulder * uRifts);
	ground = mix(ground, uCleft * (0.45 + 0.5 * fine), 0.85 * rift);

	Vents cones = vents(p, 2.0 * (flow - 0.5));
	float dryland = 1.0 - wet;
	ground = mix(ground, uStain * (0.7 + 0.6 * fine), 0.6 * cones.halo);
	ground = mix(ground, uFlow * (0.5 + 0.7 * fine), 0.9 * cones.flow);
	ground *= 1.0 - 0.6 * cones.pit;

	float deep = pow(clamp(-rise / 0.5, 0.0, 1.0), 0.6);
	vec3 ocean = deep < 0.3 ? mix(uWater[0], uWater[1], deep / 0.3) : deep < 0.65 ? mix(uWater[1], uWater[2], (deep - 0.3) / 0.35) : mix(uWater[2], uWater[3], (deep - 0.65) / 0.35);
	float cold = mix(abs(p.y), 0.5 - p.x * 1.1, uLocked) + 0.5 * (flow - 0.5) + 0.25 * (fine - 0.5) + 0.15 * high * ridges;
	float frost = smoothstep(uFrost, uFrost + 0.1, cold) * (1.0 - 0.7 * cones.flow);
	float drift = clamp(0.5 * flow + 0.5 * fine, 0.0, 1.0);
	vec3 snow = mix(mix(uSnow[0], uSnow[1], drift), uSnow[2], smoothstep(0.5, 0.8, drift));
	vec3 ice = mix(mix(uIce[0], uIce[1], clamp(0.3 + drift * 1.4, 0.0, 1.0)), uIce[2], smoothstep(0.5, 0.8, drift)) * (1.0 - 0.35 * tiles);
	float frozen = max(frost, uIced);

	vec3 color = mix(mix(ground, snow, frost * (0.9 - 0.6 * rift)), mix(ocean, ice, frozen), wet);
	float height = dryland * (0.05 + 0.22 * max(rise, 0.0) * (1.0 - 0.8 * salty) + 0.06 * (fine - 0.5) * (1.0 - 0.8 * salty) * (1.0 - 0.5 * plains) + 1.8 * cones.height + uRifts * 0.02 * shoulder - 0.05 * rift);
	return Surface(color, height, wet * (1.0 - frozen), raw);
}
`

export const RESTLESS = { layers, glsl }
