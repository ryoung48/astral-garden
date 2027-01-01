import type { Gpu, Program, RunParams, Target } from "@/ui/workers/surfaces/gpu/types"

const TEXTURES = 2

function _compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
	const shader = gl.createShader(type)!
	gl.shaderSource(shader, source)
	gl.compileShader(shader)
	return shader
}

function _program(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
	const handle = gl.createProgram()
	const shaders = [_compile(gl, gl.VERTEX_SHADER, vertex), _compile(gl, gl.FRAGMENT_SHADER, fragment)]
	for (const shader of shaders) gl.attachShader(handle, shader)
	gl.linkProgram(handle)
	if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
		throw new Error(`surface shader: ${gl.getProgramInfoLog(handle)} ${shaders.map((shader) => gl.getShaderInfoLog(shader)).join(" ")}`)
	}
	for (const shader of shaders) gl.deleteShader(shader)
	const uniforms: Program["uniforms"] = new Map()
	for (let index = 0; index < gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS); index++) {
		const { name, type } = gl.getActiveUniform(handle, index)!
		uniforms.set(name.replace("[0]", ""), { at: gl.getUniformLocation(handle, name)!, type })
	}
	return { handle, uniforms }
}

function _target(gl: WebGL2RenderingContext, width: number, height: number): Target {
	const frame = gl.createFramebuffer()
	gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
	const textures = Array.from({ length: TEXTURES }, (_, index) => {
		const texture = gl.createTexture()
		gl.bindTexture(gl.TEXTURE_2D, texture)
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, height)
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + index, gl.TEXTURE_2D, texture, 0)
		return texture
	})
	gl.drawBuffers(textures.map((_, index) => gl.COLOR_ATTACHMENT0 + index))
	return { frame, textures, width, height }
}

function _run(gl: WebGL2RenderingContext, { program, uniforms, target, width, height }: RunParams): void {
	gl.bindFramebuffer(gl.FRAMEBUFFER, target?.frame ?? null)
	gl.viewport(0, 0, width, height)
	gl.useProgram(program.handle)
	for (const [name, { at, type }] of program.uniforms) {
		const value = uniforms[name]
		if (value === undefined) throw new Error(`surface shader: ${name} is missing`)
		if (type === gl.FLOAT) gl.uniform1f(at, value as number)
		else if (type === gl.UNSIGNED_INT) gl.uniform1ui(at, value as number)
		else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, value as Float32Array)
		else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, value as Float32Array)
		else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at, false, value as Float32Array)
		else gl.uniform1i(at, Number(value))
	}
	gl.drawArrays(gl.TRIANGLES, 0, 3)
}

function create(): Gpu {
	const canvas = new OffscreenCanvas(1, 1)
	const gl = canvas.getContext("webgl2", { antialias: false, depth: false })
	if (!gl?.getExtension("EXT_color_buffer_float")) throw new Error("planets need WebGL 2 with float targets")
	gl.disable(gl.DITHER)
	return {
		canvas,
		compile: (vertex, fragment) => _program(gl, vertex, fragment),
		target: (width, height) => _target(gl, width, height),
		release: ({ frame, textures }) => {
			gl.deleteFramebuffer(frame)
			for (const texture of textures) gl.deleteTexture(texture)
		},
		run: (params) => _run(gl, params),
		bind: ({ textures }) => {
			for (const [unit, texture] of textures.entries()) {
				gl.activeTexture(gl.TEXTURE0 + unit)
				gl.bindTexture(gl.TEXTURE_2D, texture)
			}
		},
		read: ({ frame, width, height }) => {
			gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
			gl.readBuffer(gl.COLOR_ATTACHMENT0)
			const values = new Float32Array(width * height * 4)
			gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, values)
			return values
		},
	}
}

export const GPU = { create }
