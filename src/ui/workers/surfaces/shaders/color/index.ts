const linear = `
vec3 linear(vec3 color) {
	return pow(max(color, 0.0), vec3(2.2));
}
`

const ramp = `
uniform vec3 uRamp[6];
uniform int uRampCount;

vec3 ramp(float share) {
	float at = clamp(share, 0.0, 1.0) * float(uRampCount - 1);
	int low = min(int(at), uRampCount - 2);
	return mix(uRamp[low], uRamp[low + 1], at - float(low));
}
`

export const COLOR = { linear, ramp }
