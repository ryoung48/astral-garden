import { CLOUDY } from "@/ui/workers/surfaces/shaders/cloudy"
import { ICY } from "@/ui/workers/surfaces/shaders/icy"
import { LIGHT } from "@/ui/workers/surfaces/shaders/light"
import { LIVING } from "@/ui/workers/surfaces/shaders/living"
import { MOLTEN } from "@/ui/workers/surfaces/shaders/molten"
import { NOISE } from "@/ui/workers/surfaces/shaders/noise"
import { ROCKY } from "@/ui/workers/surfaces/shaders/rocky"
import type { Kind } from "@/ui/workers/surfaces/types"

const KINDS: Record<Kind, string> = {
	rocky: ROCKY.glsl,
	icy: ICY.glsl,
	molten: MOLTEN.glsl,
	living: LIVING.glsl,
	veil: CLOUDY.veil,
	banded: CLOUDY.banded,
}

const vertex = `#version 300 es
void main() {
	gl_Position = vec4(vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0), 0.0, 1.0);
}
`

const surface = (kind: Kind) => `#version 300 es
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
layout(location = 0) out vec4 colors;
layout(location = 1) out vec4 shapes;

vec3 ramp(float share) {
	float at = clamp(share, 0.0, 1.0) * float(uRampCount - 1);
	int low = min(int(at), uRampCount - 2);
	return mix(uRamp[low], uRamp[low + 1], at - float(low));
}
${NOISE.glsl}
${KINDS[kind]}
${CLOUDY.weather}
void main() {
	vec2 share = gl_FragCoord.xy / uSize;
	vec3 p;
	if (uUnrolled) {
		float high = share.y * 2.0 - 1.0;
		p = vec3(vec2(cos(share.x * 6.2831853), sin(share.x * 6.2831853)) * sqrt(1.0 - high * high), high).xzy;
	} else {
		vec2 disc = (share * 2.0 - 1.0) * uReach * vec2(1.0, -1.0);
		float away = length(disc);
		if (away > uReach) discard;
		if (away > 1.0) disc /= away;
		p = uGlobe * vec3(disc, sqrt(max(0.0, 1.0 - dot(disc, disc))));
	}
	${kind === "living" ? "if (uUnrolled) { shapes = vec4(terrain(p).height); colors = shapes; return; }" : ""}
	Surface found = surface(p);
	colors = vec4(found.color, found.mask);
	shapes = vec4(found.height, uCover > 0.0 ? weather(p) : 0.0, 0.0, 1.0);
}
`

export const SHADERS = { vertex, surface, light: LIGHT.glsl }
