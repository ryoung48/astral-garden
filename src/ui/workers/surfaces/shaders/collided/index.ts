import { COLOR } from "@/ui/workers/surfaces/shaders/color"
import { NOISE } from "@/ui/workers/surfaces/shaders/noise"

const layers = {
	VEINS: { scale: 5, octaves: 5, rough: 0.55, salt: 71 },
	BREAK: { scale: 3.4, octaves: 6, rough: 0.6, salt: 72 },
	RAYS: { scale: 5, octaves: 4, rough: 0.6, salt: 73 },
} as const

const glsl = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uLarge;
uniform sampler2D uSmall;
uniform float uPixels;
uniform float uWide;
uniform float uReach;
uniform float uSize;
uniform float uApart;
uniform vec3 uToward;
uniform vec3 uStar;
uniform vec3 uBlaze[4];
uniform vec3 uRock[2];
out vec4 pixel;
${NOISE.glsl}
${NOISE.survey(layers)}
const int ROCKS = 64;

struct Globe { vec4 color; vec3 at; };

${COLOR.linear}
Globe globe(sampler2D picture, vec2 disc, vec3 center, float size) {
	vec2 from = (disc - center.xy) / size;
	vec4 color = texture(picture, from * vec2(0.5, -0.5) / uReach + 0.5);
	if (max(abs(from.x), abs(from.y)) > uReach) color = vec4(0.0);
	return Globe(color, vec3(disc, center.z + size * sqrt(max(0.0, 1.0 - dot(from, from)))));
}

vec3 fire(float heat) {
	float at = clamp(heat, 0.0, 1.0) * 3.0;
	int low = min(int(at), 2);
	return mix(linear(uBlaze[low]), linear(uBlaze[low + 1]), at - float(low));
}

void main() {
	vec2 disc = (gl_FragCoord.xy / uPixels * 2.0 - 1.0) * uWide * vec2(1.0, -1.0);
	float unit = 2.0 * uWide / uPixels;
	float shift = (uApart + uSize - 1.0) * 0.5;
	vec3 large = -uToward * shift;
	vec3 small = large + uToward * uApart;
	float depth = (uApart * uApart + 1.0 - uSize * uSize) / (2.0 * uApart);
	float wide = sqrt(1.0 - depth * depth);
	vec3 contact = large + uToward * depth;
	vec3 front = normalize(vec3(0.0, 0.0, 1.0) - uToward * uToward.z);
	vec3 burst = contact + front * wide * 0.8;

	Globe one = globe(uLarge, disc, large, 1.0);
	Globe two = globe(uSmall, disc, small, uSize);
	bool nearer = two.color.a > 0.5 && (one.color.a <= 0.5 || two.at.z > one.at.z);
	vec3 p = nearer ? two.at : one.at;
	vec4 near = nearer ? two.color : one.color;
	vec4 far = nearer ? one.color : two.color;
	vec4 both = near + far * (1.0 - near.a);

	vec2 side = disc - burst.xy;
	float away = length(side);
	vec2 bearing = side / max(away, 1e-4);
	float solid = smoothstep(0.3, 0.9, both.a);
	spot[VEINS] = p;
	spot[BREAK] = p;
	spot[RAYS] = vec3(bearing * 1.4, away * 0.35);
	survey();

	vec3 fromContact = p - contact;
	float along = dot(fromContact, uToward);
	float ring = length(vec2(along, length(fromContact - uToward * along) - wide));
	float reached = ring / wide;
	float torn = reached * (1.0 + 0.9 * field[BREAK]);
	float blast = away / wide;
	float core = exp(-pow(torn / 0.13, 2.0));
	float veins = exp(-abs(field[VEINS]) / (0.012 + 0.03 * exp(-reached * 1.5))) * exp(-torn * 1.05);
	float streaks = pow(clamp(0.5 + field[RAYS], 0.0, 1.0), 3.0);
	float flare = exp(-blast * 2.1) * (0.3 + 2.4 * streaks) + 0.9 * exp(-pow(blast / 0.36, 2.0));
	float scorch = smoothstep(0.75, 0.12, torn);

	vec3 color = linear(both.rgb / max(both.a, 1e-3)) * both.a;
	color = mix(color, color * 0.25 + linear(uRock[0]) * 0.5, scorch * 0.75 * solid);
	color += solid * color * fire(0.7) * 5.0 * exp(-reached * 1.8);
	float molten = solid * clamp(core + veins * 1.1, 0.0, 1.3);
	color = mix(color, fire(molten) * (0.6 + 0.9 * molten), smoothstep(0.05, 0.45, molten));
	vec3 light = fire(0.35 + 0.65 * flare) * clamp(flare - 0.09, 0.0, 1.4);
	color += light * mix(0.8, 1.0, solid);
	float alpha = max(both.a, clamp(max(light.r, max(light.g, light.b)) * 1.1, 0.0, 1.0));

	for (int i = 0; i < ROCKS; i++) {
		vec3 roll = hash3(vec3(i, 3, 11));
		vec3 more = hash3(vec3(i, 7, 23));
		float turn = 6.2831853 * roll.x;
		float flung = wide * (0.25 + 1.75 * roll.y * roll.y + 0.5 * more.z);
		vec2 way = vec2(cos(turn), sin(turn));
		way = normalize(way + 0.55 * sign(dot(way, vec2(-uToward.y, uToward.x))) * normalize(vec2(-uToward.y, uToward.x)));
		vec2 center = burst.xy + way * flung;
		float size = mix(0.014, 0.1, pow(roll.z, 4.0)) * (0.6 + 0.4 * uSize);
		vec2 off = (disc - center) / size;
		float from = length(off);
		if (from > 1.6) continue;
		float angle = atan(off.y, off.x) + 6.28 * more.x;
		float edge = 0.82 + 0.16 * sin(angle * 2.0 + more.y * 9.0) + 0.06 * sin(angle * 3.0 + more.x * 9.0) + 0.035 * sin(angle * 7.0 + more.z * 9.0);
		float cover = clamp((edge - from) * size / unit + 0.5, 0.0, 1.0);
		vec3 face = vec3(off / edge, sqrt(max(0.0, 1.0 - dot(off, off) / edge / edge)));
		face = normalize(floor(face * 2.5 + more) + 0.5 - more);
		float day = max(0.0, dot(face, uStar));
		float glow = max(0.0, dot(face.xy, -way)) * exp(-flung / wide * 0.9);
		vec3 stone = mix(linear(uRock[0]), linear(uRock[1]), more.y);
		vec3 shown = stone * (0.16 + 1.8 * day) + fire(0.55) * glow * 1.1;
		color = mix(color, shown, cover);
		alpha = max(alpha, cover);
	}
	color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
	alpha = max(alpha, max(color.r, max(color.g, color.b)) * step(both.a, 0.99));
	pixel = vec4(color, min(alpha, 1.0));
}
`

export const COLLIDED = { glsl }
