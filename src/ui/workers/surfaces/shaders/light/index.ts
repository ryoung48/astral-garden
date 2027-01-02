import { COLOR } from "@/ui/workers/surfaces/shaders/color"

const glsl = `#version 300 es
precision highp float;
uniform highp usampler2D uGround;
uniform float uPixels;
uniform float uReach;
uniform float uRelief;
uniform float uWaterShine;
uniform float uLava;
uniform float uEmber;
uniform vec3 uGlow[4];
uniform vec3 uAir;
uniform vec3 uCloud;
uniform float uDepth;
uniform vec3 uStar;
uniform vec3 uPole;
uniform vec3 uRings;
uniform float uFill;
uniform float uPower;
uniform float uSunlight;
out vec4 pixel;

vec2 shape(ivec2 at) {
	return uintBitsToFloat(texelFetch(uGround, clamp(at, ivec2(0), ivec2(uPixels) - 1), 0).ba);
}

${COLOR.linear}
void main() {
	ivec2 at = ivec2(gl_FragCoord.xy);
	vec2 disc = (gl_FragCoord.xy / uPixels * 2.0 - 1.0) * uReach * vec2(1.0, -1.0);
	float away = length(disc);
	float perUnit = uPixels / 2.0 / uReach;
	float edge = clamp((1.0 - away) * perUnit + 0.5, 0.0, 1.0);
	vec3 sky = linear(uAir);

	vec4 halo = vec4(0.0);
	if (uDepth > 0.0) {
		float lit = uSunlight * smoothstep(-0.45, 0.65, dot(disc, uStar.xy) / max(away, 1e-4));
		float fade = exp((1.0 - max(away, 1.0)) / (0.008 + 0.016 * uDepth)) * clamp(1.0 - (away - 1.0) / (uReach - 1.0), 0.0, 1.0);
		halo = vec4(pow(sky, vec3(0.8 / 2.2)), min(1.0, lit * fade * 0.75 * uDepth));
	}
	if (edge == 0.0) {
		pixel = vec4(halo.rgb * halo.a, halo.a);
		return;
	}
	if (away > 1.0) disc /= away;
	vec3 p = vec3(disc, sqrt(max(0.0, 1.0 - dot(disc, disc))));
	uvec4 packed_ = texelFetch(uGround, at, 0);
	vec4 ground = vec4(unpackUnorm2x16(packed_.r), unpackUnorm2x16(packed_.g));
	vec2 here = shape(at);
	vec3 slope = vec3(shape(at + ivec2(1, 0)).r - shape(at - ivec2(1, 0)).r, shape(at - ivec2(0, 1)).r - shape(at + ivec2(0, 1)).r, 0.0) * perUnit * 0.5 * uRelief;
	slope *= smoothstep(0.0, 0.25, p.z);
	slope -= p * dot(slope, p);
	vec3 normal = normalize(p - slope);

	float facing = dot(p, uStar);
	float height = dot(uStar, uPole);
	float along = -dot(p, uPole) / (abs(height) < 0.02 ? 0.02 : height);
	float crossing = length(p + along * uStar);
	float ringed = uRings.z * step(0.0, along) * smoothstep(uRings.x, uRings.x + 0.05, crossing) * (1.0 - smoothstep(uRings.y - 0.05, uRings.y, crossing));
	float dusk = uSunlight * smoothstep(-0.06, 0.14, facing) * (1.0 - 1.2 * ringed);
	float direct = max(0.0, dot(normal, uStar)) * dusk;
	float day = max(0.0, facing) * dusk;
	float water = ground.a * uWaterShine;
	float glow = ground.a * uLava;
	ivec2 toward = ivec2(round(uStar.xy * vec2(1.0, -1.0) * 0.02 * perUnit));
	float ahead = shape(at + toward).g;
	float cover = here.g;
	float shade = 1.0 - 0.55 * ahead;
	float shine = water * (1.0 - cover) * pow(max(0.0, dot(normal, normalize(uStar + vec3(0.0, 0.0, 1.0)))), 90.0) * dusk * 0.5;
	float veil = min(1.0, uDepth * (0.07 + 0.85 * pow(1.0 - p.z, 3.0)));
	vec3 base = linear(ground.rgb);
	vec3 color = base * (uFill + uPower * direct * shade) * (1.0 - 0.6 * glow) + shine + base * glow * 1.25;
	float drowned = mix(1.0, 0.12 * uEmber * uEmber, smoothstep(-0.15, 0.3, facing));
	color += mix(linear(uGlow[0]), linear(uGlow[1]), uEmber * uEmber) * ground.a * (0.45 + 0.6 * uEmber * uEmber) * drowned;
	float puff = clamp(0.9 + 0.5 * (cover - ahead), 0.6, 1.05);
	color = mix(color, linear(uCloud) * puff * (uFill + uPower * day), cover);
	color = mix(color, sky * (uFill + 1.15 * sqrt(day)), veil);
	color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
	float alpha = edge + halo.a * (1.0 - edge);
	pixel = vec4(color * edge + halo.rgb * halo.a * (1.0 - edge), alpha);
}
`

export const LIGHT = { glsl }
