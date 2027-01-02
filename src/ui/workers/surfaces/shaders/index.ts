import { BAKED } from "@/ui/workers/surfaces/shaders/baked"
import { CLOUDY } from "@/ui/workers/surfaces/shaders/cloudy"
import { COLLIDED } from "@/ui/workers/surfaces/shaders/collided"
import { ENVELOPE } from "@/ui/workers/surfaces/shaders/envelope"
import { ICY } from "@/ui/workers/surfaces/shaders/icy"
import { LIGHT } from "@/ui/workers/surfaces/shaders/light"
import { LIVING } from "@/ui/workers/surfaces/shaders/living"
import { MOLTEN } from "@/ui/workers/surfaces/shaders/molten"
import { NOISE } from "@/ui/workers/surfaces/shaders/noise"
import { RESTLESS } from "@/ui/workers/surfaces/shaders/restless"
import { ROCKY } from "@/ui/workers/surfaces/shaders/rocky"
import { VOLCANIC } from "@/ui/workers/surfaces/shaders/volcanic"
import type { Kind, ShaderParams, Sketch } from "@/ui/workers/surfaces/types"

const KINDS: Record<Kind, Sketch> = {
	rocky: ROCKY,
	icy: ICY,
	molten: MOLTEN,
	baked: BAKED,
	volcanic: VOLCANIC,
	living: LIVING,
	restless: RESTLESS,
	veil: CLOUDY.veil,
	banded: CLOUDY.banded,
	envelope: ENVELOPE,
}

const vertex = `#version 300 es
void main() {
	gl_Position = vec4(vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0), 0.0, 1.0);
}
`

const surface = ({ kind, cloudy }: ShaderParams) => `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uSize;
uniform float uReach;
uniform bool uUnrolled;
uniform mat3 uGlobe;
uniform float uLocked;
uniform vec3 uRamp[6];
uniform int uRampCount;
uniform vec3 uStain;
out uvec4 ground;

vec3 ramp(float share) {
	float at = clamp(share, 0.0, 1.0) * float(uRampCount - 1);
	int low = min(int(at), uRampCount - 2);
	return mix(uRamp[low], uRamp[low + 1], at - float(low));
}
${NOISE.glsl}
${NOISE.survey({ ...KINDS[kind].layers, ...(cloudy ? CLOUDY.weather.layers : {}) })}
${KINDS[kind].glsl}
${cloudy ? CLOUDY.weather.glsl : ""}
void main() {
	vec2 part = gl_FragCoord.xy / uSize;
	vec3 p;
	if (uUnrolled) {
		float high = part.y * 2.0 - 1.0;
		p = vec3(vec2(cos(part.x * 6.2831853), sin(part.x * 6.2831853)) * sqrt(1.0 - high * high), high).xzy;
	} else {
		vec2 disc = (part * 2.0 - 1.0) * uReach * vec2(1.0, -1.0);
		float away = length(disc);
		if (away > uReach) discard;
		if (away > 1.0) disc /= away;
		p = uGlobe * vec3(disc, sqrt(max(0.0, 1.0 - dot(disc, disc))));
	}
	place(p);
	${cloudy ? "gather(p);" : ""}
	survey();
	Surface found = surface(p);
	float cloud = ${cloudy ? "weather(p)" : "0.0"};
	ground = uvec4(packUnorm2x16(found.color.rg), packUnorm2x16(vec2(found.color.b, found.mask)), floatBitsToUint(uUnrolled ? found.raw : found.height), floatBitsToUint(cloud));
}
`

export const SHADERS = { vertex, surface, light: LIGHT.glsl, collided: COLLIDED.glsl }
