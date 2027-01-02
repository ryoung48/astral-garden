const layers = {
	RIDGES: { scale: 6.5, octaves: 7, rough: 0.5, salt: 3, mode: "ridged" },
	ARCS: { scale: 18, octaves: 4, rough: 0.5, salt: 9, mode: "ridged" },
	SWELL: { scale: 1.7, octaves: 8, rough: 0.52, salt: 5 },
	COAST: { scale: 9, octaves: 8, rough: 0.56, salt: 7 },
	RUGGED: { scale: 2.3, octaves: 3, rough: 0.5, salt: 8 },
	RELIEF: { scale: 7, octaves: 9, rough: 0.56, salt: 2, mode: "eroded" },
	FINE: { scale: 11, octaves: 9, rough: 0.7, salt: 31 },
	PATCHES: { scale: 5, octaves: 9, rough: 0.62, salt: 32 },
	MOIST: { scale: 1.9, octaves: 9, rough: 0.6, salt: 33 },
	OLD: { scale: 1.5, octaves: 10, rough: 0.62, salt: 34 },
	BARE: { scale: 9, octaves: 6, rough: 0.5, salt: 21, mode: "ridged" },
	CRACK: { scale: 2.4, octaves: 8, rough: 0.52, salt: 41 },
	BRANCH: { scale: 5.5, octaves: 7, rough: 0.52, salt: 42 },
} as const

const glsl = `
uniform float uScale;
uniform float uShore;
uniform float uGather;
uniform float uSea;
uniform float uDry;
uniform float uFrost;
uniform float uHoar;
uniform float uCold;
uniform float uBare;
uniform float uIced;
uniform vec3 uWater[4];
uniform vec3 uSnow[3];
uniform vec3 uIce[3];
uniform vec3 uTholin;

struct Plates { float edge; vec3 id1; vec3 id2; vec3 c1; vec3 c2; };
struct Terrain { float height; float uplift; float detail; };

Plates plates(vec3 q) {
	vec3 base = floor(q);
	float first = 1e3;
	float second = 1e3;
	Plates found;
	for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
		vec3 cell = base + vec3(x, y, z);
		vec3 center = cell + 0.1 + 0.8 * hash3(cell);
		float away = length(q - center) - (hash3(cell + 211.0).x - 0.5) * 0.5;
		if (away < first) {
			second = first; found.id2 = found.id1; found.c2 = found.c1;
			first = away; found.id1 = cell; found.c1 = center;
		} else if (away < second) { second = away; found.id2 = cell; found.c2 = center; }
	}
	found.edge = 0.5 * (second - first);
	return found;
}

float continental(vec3 id, vec3 center) {
	float cap = dot(normalize(center), normalize(hash3(vec3(901.0)) - 0.5)) * 0.5 + 0.5;
	return step(uSea, mix(hash3(id + 307.0).x, cap, uGather));
}

vec3 bend;

void place(vec3 p) {
	bend = warp(p, 2.1, 5, 1.0);
	spot[RIDGES] = p + bend * 0.09;
	spot[ARCS] = p;
	spot[SWELL] = p;
	spot[COAST] = p + bend * 0.16;
	spot[RUGGED] = p;
	spot[RELIEF] = p + bend * 0.11;
	spot[FINE] = p;
	spot[PATCHES] = p + bend * 0.3;
	spot[MOIST] = p + bend * 0.5;
	spot[OLD] = p + bend * 0.5;
	spot[BARE] = p + bend * 0.09;
	spot[CRACK] = p + bend * 0.25;
	spot[BRANCH] = p + bend * 0.25;
}

Terrain terrain(vec3 p) {
	Plates found = plates((p + bend * 0.3) * uScale);
	float edge = found.edge / uScale;
	float here = continental(found.id1, found.c1);
	float there = continental(found.id2, found.c2);
	vec3 across = normalize(found.c2 - found.c1);
	float closing = clamp(0.5 * (dot(hash3(found.id1 + 401.0) * 2.0 - 1.0, across) - dot(hash3(found.id2 + 401.0) * 2.0 - 1.0, across)), -1.0, 1.0);
	float lift1 = mix(-0.6, 0.4, here) + (hash3(found.id1 + 503.0).x - 0.5) * 0.18;
	float lift2 = mix(-0.6, 0.4, there) + (hash3(found.id2 + 503.0).x - 0.5) * 0.18;
	float ridges = field[RIDGES];
	float boundary = 1.0 - smoothstep(0.0, 0.07, edge);
	float inland = smoothstep(0.0, 0.03, edge) * (1.0 - smoothstep(0.05, 0.14, edge));
	float squeeze = max(closing, 0.0);
	float uplift = here * there * squeeze * boundary * (0.55 + 0.9 * ridges) + here * (1.0 - there) * squeeze * inland * (0.45 + 0.8 * ridges);
	float arc = (1.0 - here) * (1.0 - there) * squeeze * exp(-pow((edge - 0.035) / 0.018, 2.0)) * smoothstep(0.35, 0.75, field[ARCS]) * 1.1;
	float rift = max(-closing, 0.0) * boundary * (here * there * 0.5 - (1.0 - here) * (1.0 - there) * 0.2);
	float macro = mix(0.5 * (lift1 + lift2), lift1, smoothstep(0.0, 0.09, edge)) + field[SWELL] * 0.75 + uplift * (1.0 + 0.4 * ridges) + arc - rift;
	macro += field[COAST] * 0.28 * (1.0 - smoothstep(0.0, 0.4, abs(macro - uShore)));
	float rugged = clamp(0.7 + uplift * 1.2 + field[RUGGED] * 0.9, 0.15, 1.4);
	float detail = field[RELIEF] * rugged;
	return Terrain(macro + detail * mix(0.06, 0.34, smoothstep(-0.15, 0.2, macro - uShore)), uplift, detail);
}

Surface surface(vec3 p) {
	Terrain land = terrain(p);
	float rise = land.height - uShore;
	float above = clamp(rise / 0.9, 0.0, 1.0);
	float below = clamp(-rise / 0.9, 0.0, 1.0);
	float fine = share(FINE);
	float patches = share(PATCHES);
	float moist = share(MOIST);
	float north = abs(p.y);
	float peaks = smoothstep(0.4, 1.0, 0.7 * above + 0.6 * land.uplift + 0.4 * land.detail);

	float bands = 0.35 * exp(-pow((north - 0.4) / 0.16, 2.0)) - 0.25 * exp(-pow(north / 0.14, 2.0));
	float noon = smoothstep(0.55, 0.95, p.x + 0.4 * (patches - 0.5));
	float dry = smoothstep(0.25, 0.7, uDry + mix(bands, noon * 0.9, uLocked) - 0.7 * (moist - 0.35) + 0.25 * above);
	float tone = dry * 0.85 + 0.15 * fine;
	vec3 ground = tone < 0.4 ? mix(uRamp[0], uRamp[1], tone / 0.4) : tone < 0.75 ? mix(uRamp[1], uRamp[2], (tone - 0.4) / 0.35) : mix(uRamp[2], uRamp[3], (tone - 0.75) / 0.25);
	float old = smoothstep(0.52, 0.7, share(OLD));
	ground = mix(ground, mix(uRamp[0], uRamp[5], 0.5), old * 0.55 * dry);
	ground = mix(ground, uRamp[4], smoothstep(0.6, 0.9, north + 0.18 * (fine - 0.5)) * 0.6 * (1.0 - uLocked));
	ground = mix(ground, uRamp[5], smoothstep(0.3, 0.9, peaks + 0.3 * (fine - 0.5)));
	ground *= 0.8 + 0.4 * fine;

	float deep = pow(below, 0.6);
	vec3 ocean = deep < 0.25 ? mix(uWater[0], uWater[1], deep / 0.25) : deep < 0.6 ? mix(uWater[1], uWater[2], (deep - 0.25) / 0.35) : mix(uWater[2], uWater[3], (deep - 0.6) / 0.4);
	float wet = 1.0 - smoothstep(0.0, 0.012, rise);

	float cold = mix(north, 0.5 - p.x * 1.1, uLocked) + 0.3 * (patches - 0.5) + 0.1 * (fine - 0.5);
	float edge = mix(uHoar, uFrost, wet);
	float frost = max(smoothstep(edge, edge + 0.06, cold + 0.16 * peaks), uIced * wet);
	float drift = clamp(0.5 * patches + 0.5 * fine, 0.0, 1.0);
	float bare = smoothstep(uBare, uBare + 0.3, 0.5 * field[BARE] + 0.3 * peaks + 0.4 * (patches - 0.5) + 0.3 * (fine - 0.5)) * 0.85;
	vec3 snow = mix(mix(uSnow[0], uSnow[1], drift), uSnow[2], smoothstep(0.55, 0.9, drift));
	snow = mix(snow, uTholin, uCold * smoothstep(0.45, 0.75, moist) * 0.6);
	snow = mix(snow, mix(uRamp[5], uRamp[1], 0.4) * 0.62, bare);

	float crack = field[CRACK];
	float branch = field[BRANCH];
	float shards = cellEdge(spot[CRACK] + 0.06 * (vec3(fine, patches, moist) - 0.5), 11.0, 46.0);
	float leads = exp(-pow(crack / 0.012, 2.0)) + 0.7 * exp(-pow(branch / 0.016, 2.0)) * smoothstep(0.35, 0.6, patches) + 0.3 * exp(-shards / 0.03) * smoothstep(0.5, 0.75, moist);
	float pack = clamp(0.45 + 0.9 * (drift - 0.35) - 0.35 * deep, 0.0, 1.0);
	vec3 ice = pack < 0.5 ? mix(uIce[0], uIce[1], pack * 2.0) : mix(uIce[1], uIce[2], pack * 2.0 - 1.0);
	ice = mix(ice, uWater[3], clamp(leads, 0.0, 1.0) * 0.72);

	vec3 color = mix(ground, ocean, wet);
	color = mix(color, mix(snow, ice, wet), frost);
	float height = (1.0 - wet) * (0.05 + 0.42 * max(rise, 0.0)) + wet * frost * (0.03 + 0.05 * (drift - 0.5) - 0.05 * leads) + (1.0 - wet) * 0.05 * (fine - 0.5);
	return Surface(color, height, wet * (1.0 - frost), land.height);
}
`

export const LIVING = { layers, glsl }
